// Hamkke: verified schedule and package reads
import { readAllPages } from "@/lib/readAllPages";
import { countConsumedEnrollmentLessons } from "@/lib/enrollmentLessonUsage";
import { NextResponse } from "next/server";
import { convertStudentTimeToPht } from "@/lib/lessonClock";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

interface RouteContext {
  params: Promise<{
    id: string;
    enrollmentId: string;
    lessonId: string;
  }>;
}

const VALID_STATUSES = [
  "scheduled",
  "completed",
  "no_show",
  "late_cancellation",
  "student_cancelled_rescheduled",
  "student_cancelled_credit",
  "unexpected_circumstance",
  "teacher_cancelled",
] as const;

const VALID_RESOLUTIONS = [
  "rescheduled",
  "lesson_credit",
  "counted_as_completed",
] as const;

type Status = (typeof VALID_STATUSES)[number];
type Resolution = (typeof VALID_RESOLUTIONS)[number];

interface RolloverSourceLesson {
  id: string;
  enrollment_id: string;
  student_id: string | null;
  lesson_date: string;
  schedule_time: string | null;
  duration: number;
}

interface RolloverScheduleRow {
  student_id: string | null;
  day_of_week: number;
  schedule_time: string;
}

function addUtcDays(
  dateKey: string,
  days: number
) {
  const [year, month, day] =
    dateKey.split("-").map(Number);

  const date = new Date(
    Date.UTC(
      year,
      month - 1,
      day
    )
  );

  date.setUTCDate(
    date.getUTCDate() + days
  );

  return [
    date.getUTCFullYear(),
    String(
      date.getUTCMonth() + 1
    ).padStart(2, "0"),
    String(
      date.getUTCDate()
    ).padStart(2, "0"),
  ].join("-");
}

function getUtcDayOfWeek(
  dateKey: string
) {
  const [year, month, day] =
    dateKey.split("-").map(Number);

  return new Date(
    Date.UTC(
      year,
      month - 1,
      day
    )
  ).getUTCDay();
}

async function createAutomaticRolloverLesson(
  supabase: Awaited<
    ReturnType<typeof createClient>
  >,
  sourceLesson: RolloverSourceLesson
) {
  /*
   * One credited lesson may create only one rollover lesson.
   * The unique database index on rollover_source_lesson_id
   * protects this even if the request is retried.
   */
  const {
    data: existingRollover,
    error: existingRolloverError,
  } = await supabase
    .from("lessons")
    .select(`
      id,
      enrollment_id,
      student_id,
      lesson_number,
      lesson_date,
      schedule_time,
      duration,
      attendance_status,
      consumes_lesson,
      rollover_source_lesson_id
    `)
    .eq(
      "rollover_source_lesson_id",
      sourceLesson.id
    )
    .maybeSingle();

  if (existingRolloverError) {
    throw new Error(
      `Unable to check for an existing rollover lesson: ${existingRolloverError.message}`
    );
  }

  if (existingRollover) {
    return existingRollover;
  }

  /*
   * IMPORTANT SHARED-ENROLLMENT RULE
   *
   * A credit adds ONE lesson back to the package as a whole.
   * It does not necessarily add a lesson for the student who
   * received the original credit.
   *
   * We therefore continue the enrollment's complete recurring
   * schedule in chronological order and assign the new lesson to
   * whichever participant owns that next recurring slot.
   */
  const {
    data: enrollmentLessons,
    error: enrollmentLessonsError,
  } = await supabase
    .from("lessons")
    .select(`
      lesson_number,
      lesson_date,
      schedule_time
    `)
    .eq(
      "enrollment_id",
      sourceLesson.enrollment_id
    );

  if (enrollmentLessonsError) {
    throw new Error(
      `Unable to load the enrollment lessons: ${enrollmentLessonsError.message}`
    );
  }

  const highestLessonNumber =
    (enrollmentLessons ?? [])
      .reduce(
        (highest, lesson) =>
          Math.max(
            highest,
            Number(
              lesson.lesson_number ?? 0
            )
          ),
        0
      );

  const lessonPoints =
    (enrollmentLessons ?? [])
      .filter(
        (lesson) =>
          Boolean(lesson.lesson_date)
      )
      .map((lesson) => ({
        date: String(lesson.lesson_date),
        time:
          lesson.schedule_time
            ? String(lesson.schedule_time)
            : "00:00:00",
      }))
      .sort((a, b) => {
        const dateCompare =
          a.date.localeCompare(b.date);

        if (dateCompare !== 0) {
          return dateCompare;
        }

        return a.time.localeCompare(b.time);
      });

  const lastExistingPoint =
    lessonPoints[
      lessonPoints.length - 1
    ] ?? {
      date: sourceLesson.lesson_date,
      time:
        sourceLesson.schedule_time ??
        "00:00:00",
    };

  const {
    data: scheduleRows,
    error: scheduleRowsError,
  } = await supabase
    .from("enrollment_schedules")
    .select(`
      student_id,
      day_of_week,
      schedule_time
    `)
    .eq(
      "enrollment_id",
      sourceLesson.enrollment_id
    );

  if (scheduleRowsError) {
    throw new Error(
      `Unable to load the recurring schedule: ${scheduleRowsError.message}`
    );
  }

  const allScheduleRows =
    ((scheduleRows ?? []) as RolloverScheduleRow[])
      .filter(
        (row) =>
          row.schedule_time !== null &&
          row.schedule_time !== undefined
      )
      .sort((a, b) => {
        const dayDifference =
          Number(a.day_of_week) -
          Number(b.day_of_week);

        if (dayDifference !== 0) {
          return dayDifference;
        }

        return String(
          a.schedule_time
        ).localeCompare(
          String(b.schedule_time)
        );
      });

  if (allScheduleRows.length === 0) {
    throw new Error(
      "No recurring enrollment schedule was found for this enrollment."
    );
  }

  let rolloverDate: string | null =
    null;
  let rolloverTime: string | null =
    null;
  let rolloverStudentId:
    | string
    | null = null;

  /*
   * Search from the current final lesson forward.
   * Offset 0 is intentional: when a shared enrollment has two
   * students on the same day, a later slot that same day must be
   * eligible to become the next package lesson.
   */
  for (
    let offset = 0;
    offset <= 366;
    offset += 1
  ) {
    const candidateDate =
      addUtcDays(
        lastExistingPoint.date,
        offset
      );

    const candidateDay =
      getUtcDayOfWeek(
        candidateDate
      );

    const matchingRows =
      allScheduleRows
        .filter(
          (row) =>
            Number(
              row.day_of_week
            ) === candidateDay
        )
        .sort((a, b) =>
          String(
            a.schedule_time
          ).localeCompare(
            String(
              b.schedule_time
            )
          )
        );

    for (const row of matchingRows) {
      const candidateTime =
        String(row.schedule_time);

      const isAfterCurrentEnd =
        candidateDate >
          lastExistingPoint.date ||
        (
          candidateDate ===
            lastExistingPoint.date &&
          candidateTime >
            lastExistingPoint.time
        );

      if (!isAfterCurrentEnd) {
        continue;
      }

      rolloverDate = candidateDate;
      rolloverTime = candidateTime;
      rolloverStudentId =
        row.student_id ??
        sourceLesson.student_id;

      break;
    }

    if (
      rolloverDate &&
      rolloverTime
    ) {
      break;
    }
  }

  if (
    !rolloverDate ||
    !rolloverTime ||
    !rolloverStudentId
  ) {
    throw new Error(
      "Unable to find the next recurring enrollment slot for the rollover lesson."
    );
  }

  const {
    data: rolloverLesson,
    error: rolloverInsertError,
  } = await supabase
    .from("lessons")
    .insert({
      enrollment_id:
        sourceLesson.enrollment_id,

      student_id:
        rolloverStudentId,

      lesson_number:
        highestLessonNumber + 1,

      lesson_date:
        rolloverDate,

      duration:
        sourceLesson.duration,

      schedule_time:
        rolloverTime,

      attendance_status:
        "scheduled",

      consumes_lesson:
        false,

      resolution:
        null,

      notes:
        null,

      original_lesson_date:
        sourceLesson.lesson_date,

      rescheduled_at:
        null,

      actual_teacher_id:
        null,

      substitute_teacher_id:
        null,

      rollover_source_lesson_id:
        sourceLesson.id,
    })
    .select(`
      id,
      enrollment_id,
      student_id,
      lesson_number,
      lesson_date,
      schedule_time,
      duration,
      attendance_status,
      consumes_lesson,
      rollover_source_lesson_id
    `)
    .single();

  if (rolloverInsertError) {
    if (
      rolloverInsertError.code ===
      "23505"
    ) {
      const {
        data: retryRollover,
        error: retryLookupError,
      } = await supabase
        .from("lessons")
        .select(`
          id,
          enrollment_id,
          student_id,
          lesson_number,
          lesson_date,
          schedule_time,
          duration,
          attendance_status,
          consumes_lesson,
          rollover_source_lesson_id
        `)
        .eq(
          "rollover_source_lesson_id",
          sourceLesson.id
        )
        .maybeSingle();

      if (
        !retryLookupError &&
        retryRollover
      ) {
        return retryRollover;
      }
    }

    throw new Error(
      `Unable to create the rollover lesson: ${rolloverInsertError.message}`
    );
  }

  return rolloverLesson;
}


async function syncEnrollmentCompletionStatus(
  supabase: ReturnType<typeof createAdminClient>,
  enrollmentId: string
) {
  const { data: enrollment, error: enrollmentError } = await supabase
    .from("enrollments")
    .select("id, status, number_of_lessons")
    .eq("id", enrollmentId)
    .single();

  if (enrollmentError) {
    throw new Error(`Unable to load enrollment completion state: ${enrollmentError.message}`);
  }

  // Never overwrite an explicitly cancelled enrollment.
  if (enrollment.status === "cancelled") return enrollment.status;

  const usage = await readAllPages((from,to) => supabase.from("lessons")
    .select("id, consumes_lesson, attendance_status, resolution", {count:"exact"})
    .eq("enrollment_id",enrollmentId).order("id").range(from,to));
  if (usage.error || !usage.data) throw new Error("Unable to verify enrollment usage.");
  const consumedLessons = countConsumedEnrollmentLessons(usage.data);
  const packageLessons = Number(enrollment.number_of_lessons ?? 0);
  const nextStatus = packageLessons > 0 && consumedLessons >= packageLessons
    ? "completed"
    : "active";

  if (enrollment.status !== nextStatus) {
    const { error: statusError } = await supabase
      .from("enrollments")
      .update({ status: nextStatus })
      .eq("id", enrollmentId);

    if (statusError) {
      throw new Error(`Unable to update enrollment completion state: ${statusError.message}`);
    }
  }

  return nextStatus;
}
export async function PATCH(
  request: Request,
  { params }: RouteContext
) {
  const { id, enrollmentId, lessonId } = await params;

  /*
   * ------------------------------------------------------------
   * REQUEST BODY
   * ------------------------------------------------------------
   */

  const body = await request.json();

  const status = body.status as Status;
  // Owner submissions are already in student local time. Never subtract the offset here.
  if (body.resolution === "rescheduled" && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(body.schedule_time ?? ""))) {
    return NextResponse.json({error:"Choose a valid student-local time."},{status:400});
  }

  const resolution =
    body.resolution === null ||
    body.resolution === undefined ||
    body.resolution === ""
      ? null
      : (body.resolution as Resolution);

  const lessonDate =
    body.lesson_date === null ||
    body.lesson_date === undefined ||
    body.lesson_date === ""
      ? null
      : String(body.lesson_date);

  const notes =
    body.notes === null ||
    body.notes === undefined ||
    body.notes === ""
      ? null
      : String(body.notes);

  /*
   * ------------------------------------------------------------
   * VALIDATE STATUS
   * ------------------------------------------------------------
   */

  if (!VALID_STATUSES.includes(status)) {
    return NextResponse.json(
      {
        error: "Invalid lesson status.",
      },
      { status: 400 }
    );
  }

  /*
   * ------------------------------------------------------------
   * VALIDATE RESOLUTION
   * ------------------------------------------------------------
   */

  if (
    resolution !== null &&
    !VALID_RESOLUTIONS.includes(resolution)
  ) {
    return NextResponse.json(
      {
        error: "Invalid lesson resolution.",
      },
      { status: 400 }
    );
  }

  /*
   * ------------------------------------------------------------
   * APPLY POLICY RULES
   * ------------------------------------------------------------
   */

  let consumesLesson = false;

  /*
   * These outcomes consume the lesson.
   */

  if (
    status === "completed" ||
    status === "no_show" ||
    status === "late_cancellation"
  ) {
    consumesLesson = true;
  }

  /*
   * Scheduled lessons do not consume a lesson
   * and cannot have a resolution.
   */

  if (status === "scheduled") {
    if (resolution !== null) {
      return NextResponse.json(
        {
          error:
            "A scheduled lesson cannot have a resolution.",
        },
        { status: 400 }
      );
    }

    consumesLesson = false;
  }

  /*
   * Completed lessons do not require a resolution.
   */

  if (
    status === "completed" &&
    resolution !== null
  ) {
    return NextResponse.json(
      {
        error:
          "A completed lesson cannot have a resolution.",
      },
      { status: 400 }
    );
  }

  /*
   * No-shows consume the lesson and cannot have
   * a resolution.
   */

  if (
    status === "no_show" &&
    resolution !== null
  ) {
    return NextResponse.json(
      {
        error:
          "A no-show cannot have a resolution.",
      },
      { status: 400 }
    );
  }

  /*
   * Late cancellations consume the lesson and
   * cannot have a resolution.
   */

  if (
    status === "late_cancellation" &&
    resolution !== null
  ) {
    return NextResponse.json(
      {
        error:
          "A late cancellation cannot have a resolution.",
      },
      { status: 400 }
    );
  }

  /*
   * ------------------------------------------------------------
   * STUDENT CANCELLATION WITH RESCHEDULING
   * ------------------------------------------------------------
   */

  if (
    status ===
    "student_cancelled_rescheduled"
  ) {
    if (resolution !== "rescheduled") {
      return NextResponse.json(
        {
          error:
            "Student cancellation with rescheduling requires the rescheduled resolution.",
        },
        { status: 400 }
      );
    }

    if (!lessonDate) {
      return NextResponse.json(
        {
          error:
            "A new lesson date is required when rescheduling.",
        },
        { status: 400 }
      );
    }

    consumesLesson = false;
  }

  /*
   * ------------------------------------------------------------
   * STUDENT CANCELLATION WITH LESSON CREDIT
   * ------------------------------------------------------------
   */

  if (
    status ===
    "student_cancelled_credit"
  ) {
    if (resolution !== "lesson_credit") {
      return NextResponse.json(
        {
          error:
            "Student cancellation with credit requires the lesson credit resolution.",
        },
        { status: 400 }
      );
    }

    consumesLesson = false;
  }

  /*
   * ------------------------------------------------------------
   * UNEXPECTED CIRCUMSTANCE
   * ------------------------------------------------------------
   */

  if (
    status ===
    "unexpected_circumstance"
  ) {
    if (
      resolution !== "rescheduled" &&
      resolution !== "lesson_credit" &&
      resolution !== "counted_as_completed"
    ) {
      return NextResponse.json(
        {
          error:
            "Unexpected circumstance requires a resolution.",
        },
        { status: 400 }
      );
    }

    if (
      resolution === "rescheduled" &&
      !lessonDate
    ) {
      return NextResponse.json(
        {
          error:
            "A new lesson date is required when rescheduling.",
        },
        { status: 400 }
      );
    }

    consumesLesson =
      resolution ===
      "counted_as_completed";
  }

  /*
   * ------------------------------------------------------------
   * TEACHER CANCELLATION
   * ------------------------------------------------------------
   *
   * A teacher cancellation must either be:
   *
   *   - rescheduled
   *   - converted to lesson credit
   *
   * It never consumes the student's lesson.
   */

  if (status === "teacher_cancelled") {
    if (
      resolution !== "rescheduled" &&
      resolution !== "lesson_credit"
    ) {
      return NextResponse.json(
        {
          error:
            "Teacher cancellation requires either rescheduling or lesson credit.",
        },
        { status: 400 }
      );
    }

    if (
      resolution === "rescheduled" &&
      !lessonDate
    ) {
      return NextResponse.json(
        {
          error:
            "A new lesson date is required when rescheduling.",
        },
        { status: 400 }
      );
    }

    consumesLesson = false;
  }

  /*
   * ------------------------------------------------------------
   * CREATE SUPABASE CLIENT
   * ------------------------------------------------------------
   */

  const session = await createClient();

  /*
   * AUTHENTICATION + AUTHORIZATION
   *
   * Lesson administration through this route is an owner-admin operation.
   * Authenticate before reading or modifying enrollment lesson records.
   */
  const {
    data: { user },
    error: userError,
  } = await session.auth.getUser();

  if (userError || !user) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401 }
    );
  }

  const {
    data: profile,
    error: profileError,
  } = await session
    .from("profiles")
    .select("id, role, status")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error(
      "Lesson authorization profile lookup error:",
      profileError
    );

    return NextResponse.json(
      { error: "Unable to verify access." },
      { status: 500 }
    );
  }

  const role = String(
    profile?.role || ""
  ).toLowerCase();

  const profileStatus = String(
    profile?.status || ""
  ).toLowerCase();

  if (
    !profile ||
    role !== "owner" ||
    profileStatus !== "active"
  ) {
    return NextResponse.json(
      { error: "Access denied." },
      { status: 403 }
    );
  }

  /*
   * ------------------------------------------------------------
   * VERIFY ENROLLMENT ACCESS
   * ------------------------------------------------------------
   *
   * IMPORTANT FOR SHARED ENROLLMENTS
   *
   * We cannot use:
   *
   *   enrollments.student_id = id
   *
   * because shared enrollments use the
   * enrollment_students table.
   *
   * The current student is authorized if they
   * belong to the enrollment through
   * enrollment_students.
   *
   * This works for:
   *
   *   Individual enrollment
   *   Shared enrollment
   */

  // Owner authorization must pass before privileged data access.
  const supabase = createAdminClient();

  const {
    data: enrollmentParticipant,
    error: enrollmentParticipantError,
  } = await supabase
    .from("enrollment_students")
    .select("student_id")
    .eq("enrollment_id", enrollmentId)
    .eq("student_id", id)
    .maybeSingle();

  if (
    enrollmentParticipantError
  ) {
    console.error(
      "ENROLLMENT PARTICIPANT LOOKUP ERROR:",
      {
        code:
          enrollmentParticipantError.code,
        message:
          enrollmentParticipantError.message,
        details:
          enrollmentParticipantError.details,
        hint:
          enrollmentParticipantError.hint,
      }
    );

    return NextResponse.json(
      {
        error:
          "Unable to verify enrollment access.",
      },
      { status: 500 }
    );
  }

  /*
   * If the student is not connected to this enrollment,
   * they cannot update its lessons.
   */

  if (!enrollmentParticipant) {
    return NextResponse.json(
      {
        error:
          "This student is not linked to this enrollment.",
      },
      { status: 403 }
    );
  }

  /*
   * ------------------------------------------------------------
   * FIND LESSON
   * ------------------------------------------------------------
   *
   * IMPORTANT:
   *
   * We identify the lesson by:
   *
   *   lesson.id
   *   lesson.enrollment_id
   *
   * We intentionally DO NOT filter by:
   *
   *   enrollment.student_id
   *
   * because that does not correctly support
   * shared enrollments.
   *
   * Once the current student has been verified
   * as a participant of the enrollment, they can
   * update the shared lesson track.
   */

  const {
    data: lesson,
    error: lessonLookupError,
  } = await supabase
    .from("lessons")
    .select(`
      id,
      enrollment_id,
      student_id,
      lesson_number,
      lesson_date,
      original_schedule_time,
      original_lesson_date,
      rescheduled_at,
      schedule_time,
      duration,
      attendance_status,
      consumes_lesson,
      resolution,
      actual_teacher_id,
      notes
    `)
    .eq("id", lessonId)
    .eq("enrollment_id", enrollmentId)
    .maybeSingle();

  if (
    lessonLookupError
  ) {
    console.error(
      "LESSON LOOKUP ERROR:",
      {
        code:
          lessonLookupError.code,
        message:
          lessonLookupError.message,
        details:
          lessonLookupError.details,
        hint:
          lessonLookupError.hint,
      }
    );

    return NextResponse.json(
      {
        error:
          "Unable to find lesson.",
        details:
          lessonLookupError.message,
      },
      { status: 500 }
    );
  }

  if (!lesson) {
    return NextResponse.json(
      {
        error: "Lesson not found.",
      },
      { status: 404 }
    );
  }

  /*
   * ------------------------------------------------------------
   * RESOLVE ACTUAL TEACHER FOR PAYABLE OUTCOMES
   * ------------------------------------------------------------
   *
   * Payroll must never trust a teacher ID supplied by the browser.
   * Instead, the server resolves the teacher from teacher_assignments.
   *
   * For shared enrollments, lesson.student_id identifies which
   * enrollment participant this particular lesson belongs to.
   *
   * The assignment must also cover the lesson date so a later teacher
   * reassignment does not incorrectly claim an older lesson.
   */

  if (resolution === "rescheduled") {
    let participant = lesson.student_id;
    if (!participant) {
      const members = await supabase.from("enrollment_students").select("student_id").eq("enrollment_id", enrollmentId).limit(2);
      if (members.error || members.data?.length !== 1) {
        return NextResponse.json({error:"Check which student this lesson belongs to before rescheduling."},{status:409});
      }
      participant = members.data[0].student_id;
    }
    const zone = await supabase.from("students").select("timezone").eq("id", participant).single();
    if (zone.error || !zone.data?.timezone || !lessonDate ||
        !convertStudentTimeToPht(lessonDate,body.schedule_time,zone.data.timezone).time) {
      return NextResponse.json({error:"Check this student's time zone and choose a valid local date and time."},{status:400});
    }
  }

  const isPayableOutcome =
    status === "completed" ||
    status === "no_show" ||
    status === "late_cancellation";

  let actualTeacherId: string | null = null;

  if (isPayableOutcome) {
    const targetStudentId = lesson.student_id;

    let enrollmentStudentId: string | null = null;

    if (targetStudentId) {
      const {
        data: lessonParticipant,
        error: lessonParticipantError,
      } = await supabase
        .from("enrollment_students")
        .select("id")
        .eq("enrollment_id", enrollmentId)
        .eq("student_id", targetStudentId)
        .maybeSingle();

      if (lessonParticipantError) {
        console.error(
          "LESSON PARTICIPANT LOOKUP ERROR:",
          lessonParticipantError
        );

        return NextResponse.json(
          {
            error:
              "Unable to determine the student connected to this lesson.",
          },
          { status: 500 }
        );
      }

      enrollmentStudentId = lessonParticipant?.id ?? null;
    } else {
      /*
       * Legacy individual lessons may not have lesson.student_id.
       * We can safely infer the participant only when the enrollment
       * has exactly one student.
       */
      const {
        data: enrollmentParticipants,
        error: enrollmentParticipantsError,
      } = await supabase
        .from("enrollment_students")
        .select("id")
        .eq("enrollment_id", enrollmentId);

      if (enrollmentParticipantsError) {
        console.error(
          "ENROLLMENT PARTICIPANTS LOOKUP ERROR:",
          enrollmentParticipantsError
        );

        return NextResponse.json(
          {
            error:
              "Unable to determine the participant connected to this lesson.",
          },
          { status: 500 }
        );
      }

      if ((enrollmentParticipants || []).length === 1) {
        enrollmentStudentId = enrollmentParticipants![0].id;
      } else {
        return NextResponse.json(
          {
            error:
              "This shared lesson does not identify which student it belongs to, so the responsible teacher cannot be determined safely.",
          },
          { status: 409 }
        );
      }
    }

    if (!enrollmentStudentId) {
      return NextResponse.json(
        {
          error:
            "The enrollment participant for this lesson could not be found.",
        },
        { status: 409 }
      );
    }

    if (!lesson.lesson_date) {
      return NextResponse.json(
        {
          error:
            "The lesson date is required before the responsible teacher can be determined.",
        },
        { status: 409 }
      );
    }

    const {
      data: matchingAssignments,
      error: assignmentLookupError,
    } = await supabase
      .from("teacher_assignments")
      .select(
        `
          id,
          teacher_id,
          start_date,
          end_date,
          status,
          created_at
        `
      )
      .eq("enrollment_student_id", enrollmentStudentId)
      .lte("start_date", lesson.lesson_date)
      .order("start_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (assignmentLookupError) {
      console.error(
        "TEACHER ASSIGNMENT LOOKUP ERROR:",
        assignmentLookupError
      );

      return NextResponse.json(
        {
          error:
            "Unable to determine the teacher responsible for this lesson.",
        },
        { status: 500 }
      );
    }

    const matchingAssignment =
      (matchingAssignments || []).find((assignment) => {
        if (!assignment.end_date) {
          return true;
        }

        return assignment.end_date >= lesson.lesson_date;
      }) ?? null;

    if (!matchingAssignment) {
      return NextResponse.json(
        {
          error:
            "No teacher assignment covers this lesson date. Assign the student to the correct teacher before recording a payable lesson outcome.",
        },
        { status: 409 }
      );
    }

    actualTeacherId = matchingAssignment.teacher_id;
  }

  /*
   * ------------------------------------------------------------
   * PRESERVE ORIGINAL DATE
   * ------------------------------------------------------------
   *
   * The first time a lesson is rescheduled, its original
   * lesson date is preserved permanently.
   *
   * Lesson number never changes.
   */

  const originalLessonDate =
    lesson.original_lesson_date ??
    lesson.lesson_date;

  /*
   * ------------------------------------------------------------
   * BUILD UPDATE
   * ------------------------------------------------------------
   */

  const updateData: {
    attendance_status: Status;
    consumes_lesson: boolean;
    resolution: Resolution | null;
    notes: string | null;
    actual_teacher_id: string | null;
    original_lesson_date?: string | null;
    schedule_time?: string;
    original_schedule_time?: string | null;
    lesson_date?: string | null;
    rescheduled_at?: string | null;
  } = {
    attendance_status: status,
    consumes_lesson: consumesLesson,
    resolution,
    notes:
      status !== lesson.attendance_status
        ? (body.notes_edited === true || (notes !== null && notes.trim() !== (lesson.notes ?? "").trim())
            ? notes
            : null)
        : (body.notes === undefined ? lesson.notes : notes),
    actual_teacher_id: actualTeacherId,
  };

  /*
   * ------------------------------------------------------------
   * RESCHEDULING
   * ------------------------------------------------------------
   *
   * Rescheduling changes the date but NEVER
   * changes the lesson number.
   */

  if (resolution === "rescheduled") {
    updateData.original_lesson_date =
      originalLessonDate;

    updateData.lesson_date =
      lessonDate;
    updateData.original_schedule_time = lesson.original_schedule_time ?? lesson.schedule_time;
    updateData.schedule_time = body.schedule_time;

    updateData.rescheduled_at =
      new Date().toISOString();
  }

  /*
   * ------------------------------------------------------------
   * NON-RESCHEDULED UPDATE
   * ------------------------------------------------------------
   *
   * Preserve the existing lesson date/history.
   */

  if (resolution !== "rescheduled") {
    updateData.lesson_date =
      lesson.lesson_date;

    updateData.original_lesson_date =
      lesson.original_lesson_date ??
      lesson.lesson_date;

    updateData.rescheduled_at =
      lesson.rescheduled_at;
  }

  /*
   * ------------------------------------------------------------
   * UPDATE LESSON
   * ------------------------------------------------------------
   *
   * The update is performed using the actual lesson ID.
   *
   * This means:
   *
   *   Dasom viewing lesson #2
   *        ↓
   *   lesson.id = ABC
   *        ↓
   *   update lesson ABC
   *
   * and:
   *
   *   Bin viewing lesson #2
   *        ↓
   *   lesson.id = ABC
   *        ↓
   *   update the SAME lesson ABC
   *
   * This is what we want for the shared lesson pool.
   */

  const {
    error: updateError,
  } = await supabase
    .from("lessons")
    .update(updateData)
    .eq("id", lessonId)
    .eq("enrollment_id", enrollmentId);

  if (updateError) {
    console.error(
      "LESSON UPDATE ERROR:",
      {
        code:
          updateError.code,
        message:
          updateError.message,
        details:
          updateError.details,
        hint:
          updateError.hint,
      }
    );

    return NextResponse.json(
      {
        error:
          updateError.message.startsWith("Cannot reverse this credit")
            ? updateError.message
            : "Unable to update lesson.",
        details:
          updateError.message,
      },
      { status: updateError.message.startsWith("Cannot reverse this credit") ? 409 : 500 }
    );
  }

  /*
   * ------------------------------------------------------------
   * AUTOMATIC LESSON-CREDIT ROLLOVER
   * ------------------------------------------------------------
   *
   * A lesson credit does not consume the package. Preserve the
   * credited lesson as history, then append one new scheduled
   * lesson after the package's current last date.
   *
   * Explicit "rescheduled" outcomes keep their existing behavior
   * and are NOT auto-rolled.
   */
  let rolloverLesson = null;

  if (
    resolution === "lesson_credit" &&
    consumesLesson === false
  ) {
    try {
      rolloverLesson =
        await createAutomaticRolloverLesson(
          supabase,
          {
            id: lesson.id,
            enrollment_id:
              lesson.enrollment_id,
            student_id:
              lesson.student_id,
            lesson_date:
              lesson.lesson_date,
            schedule_time:
              lesson.schedule_time,
            duration:
              Number(
                lesson.duration
              ),
          }
        );
    } catch (rolloverError) {
      console.error(
        "AUTOMATIC ROLLOVER ERROR:",
        rolloverError
      );

      return NextResponse.json(
        {
          error:
            "The lesson credit was saved, but the automatic rollover lesson could not be created.",
          credit_saved: true,
          details:
            rolloverError instanceof Error
              ? rolloverError.message
              : "Unknown rollover error.",
        },
        { status: 500 }
      );
    }
  }

  /*
   * ------------------------------------------------------------
   * RETURN UPDATED LESSON
   * ------------------------------------------------------------
   */

  await syncEnrollmentCompletionStatus(
    supabase,
    lesson.enrollment_id
  );

  return NextResponse.json({
    success: true,

    lesson: {
      id: lesson.id,

      enrollment_id:
        lesson.enrollment_id,

      student_id:
        lesson.student_id,

      lesson_number:
        lesson.lesson_number,

      status,

      consumes_lesson:
        consumesLesson,

      resolution,

      actual_teacher_id:
        actualTeacherId,

      original_lesson_date:
        originalLessonDate,

      lesson_date:
        resolution === "rescheduled"
          ? lessonDate
          : lesson.lesson_date,
    },

    rollover_lesson:
      rolloverLesson,
  });
}