// Hamkke: verified schedule and package reads
import { readAllPages } from "@/lib/readAllPages";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

type Teacher = {
  id: string;
  full_name: string | null;
  teacher_number: string | null;
};

type LessonRow = {
  id: string;
  enrollment_id: string;
  student_id: string | null;
  lesson_number: number;
  lesson_date: string;
  schedule_time: string | null;
  duration: number;
  attendance_status: string;
  substitute_teacher_id: string | null;
};

type Availability = {
  teacher_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
};

type AdditionalAvailability = {
  teacher_id: string;
  availability_date: string;
  start_time: string;
  end_time: string;
};

type EnrollmentSchedule = {
  enrollment_id: string;
  student_id: string;
  day_of_week: number;
  schedule_time: string;
};

function normalizeTime(value: string | null | undefined) {
  const match = String(value || "").match(/^(\d{1,2}):(\d{2})/);
  return match ? `${match[1].padStart(2, "0")}:${match[2]}` : "";
}

function timeToMinutes(value: string) {
  const [hour, minute] = normalizeTime(value).split(":").map(Number);
  return hour * 60 + minute;
}

function addDays(dateKey: string, days: number) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function getDayOfWeek(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

import { convertStudentTimeToPht } from "@/lib/lessonClock";

function fitsBlock(
  startTime: string,
  duration: number,
  block: { start_time: string; end_time: string }
) {
  const start = timeToMinutes(startTime);
  const end = start + duration;
  return (
    start >= timeToMinutes(block.start_time) &&
    end <= timeToMinutes(block.end_time)
  );
}

async function authorizeOwner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    };
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("id, role, status")
    .eq("id", user.id)
    .maybeSingle();

  if (
    !profile ||
    profile.status !== "active" ||
    !["owner", "admin"].includes(profile.role)
  ) {
    return {
      error: NextResponse.json(
        { error: "Only an active Owner or Admin can view the daily schedule." },
        { status: 403 }
      ),
    };
  }

  return { admin, error: null };
}

export async function GET(request: Request) {
  try {
    const auth = await authorizeOwner();
    if (auth.error || !auth.admin) return auth.error!;

    const date = new URL(request.url).searchParams.get("date");

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { error: "A valid date is required." },
        { status: 400 }
      );
    }

    const admin = auth.admin;

    const [
      lessonsResult,
      teachersResult,
      regularAvailabilityResult,
      additionalAvailabilityResult,
      activeAssignmentsResult,
    ] = await Promise.all([
      readAllPages((pageStart, pageEnd) => admin
        .from("lessons")
        .select(
          "id, enrollment_id, student_id, lesson_number, lesson_date, schedule_time, duration, attendance_status, substitute_teacher_id", { count: "exact" }
        )
        .neq("attendance_status", "frozen")
        .gte("lesson_date", addDays(date, -1))
        .lte("lesson_date", addDays(date, 1)).order("id", { ascending: true }).range(pageStart, pageEnd)),
      readAllPages((pageStart, pageEnd) => admin
        .from("profiles")
        .select("id, full_name, teacher_number", { count: "exact" })
        .eq("role", "teacher")
        .eq("status", "active")
        .order("full_name").order("id", { ascending: true }).range(pageStart, pageEnd)),
      readAllPages((pageStart, pageEnd) => admin
        .from("teacher_availability")
        .select("teacher_id, day_of_week, start_time, end_time", { count: "exact" }).order("id", { ascending: true }).range(pageStart, pageEnd)),
      readAllPages((pageStart, pageEnd) => admin
        .from("teacher_sub_availability")
        .select("teacher_id, availability_date, start_time, end_time", { count: "exact" })
        .eq("availability_date", date).order("id", { ascending: true }).range(pageStart, pageEnd)),
      readAllPages((pageStart, pageEnd) => admin
        .from("teacher_assignments")
        .select("id, enrollment_student_id, teacher_id, start_date, end_date, status", { count: "exact" })
        .eq("status", "active").order("id", { ascending: true }).range(pageStart, pageEnd)),
    ]);

    for (const result of [
      lessonsResult,
      teachersResult,
      regularAvailabilityResult,
      additionalAvailabilityResult,
      activeAssignmentsResult,
    ]) {
      if (result.error) throw new Error(result.error.message);
    }

    const lessonRows = (lessonsResult.data || []) as LessonRow[];
    const teachers = (teachersResult.data || []) as Teacher[];
    const regularAvailability =
      (regularAvailabilityResult.data || []) as Availability[];
    const additionalAvailability =
      (additionalAvailabilityResult.data || []) as AdditionalAvailability[];
    const activeAssignments = activeAssignmentsResult.data || [];

    const studentIds = [
      ...new Set(lessonRows.map((lesson) => lesson.student_id).filter(Boolean)),
    ] as string[];

    const { data: students, error: studentsError } = studentIds.length
      ? await readAllPages((pageStart, pageEnd) => admin
          .from("students")
          .select("id, student_number, full_name, preferred_name, timezone", { count: "exact" })
          .in("id", studentIds).order("id", { ascending: true }).range(pageStart, pageEnd))
      : { data: [], error: null };

    if (studentsError) throw new Error(studentsError.message);

    const studentMap = new Map(
      (students || []).map((student) => [student.id, student])
    );

    const dailyLessons = lessonRows.flatMap((lesson) => {
      if (!lesson.student_id) return [];
      const student = studentMap.get(lesson.student_id);
      if (!student) return [];

      const converted = convertStudentTimeToPht(
        lesson.lesson_date,
        lesson.schedule_time,
        student.timezone
      );

      if (converted.date !== date || !converted.time) return [];

      return [
        {
          lesson,
          student,
          pht_date: converted.date,
          pht_time: normalizeTime(converted.time),
        },
      ];
    });

    const enrollmentIds = [
      ...new Set(dailyLessons.map(({ lesson }) => lesson.enrollment_id)),
    ];

    const [
      enrollmentStudentsResult,
      schedulesResult,
    ] = await Promise.all([
      enrollmentIds.length && studentIds.length
        ? readAllPages((pageStart, pageEnd) => admin
            .from("enrollment_students")
            .select("id, enrollment_id, student_id", { count: "exact" })
            .in("enrollment_id", enrollmentIds)
            .in("student_id", studentIds).order("id", { ascending: true }).range(pageStart, pageEnd))
        : Promise.resolve({ data: [], error: null }),
      enrollmentIds.length && studentIds.length
        ? readAllPages((pageStart, pageEnd) => admin
            .from("enrollment_schedules")
            .select("enrollment_id, student_id, day_of_week, schedule_time", { count: "exact" })
            .in("enrollment_id", enrollmentIds)
            .in("student_id", studentIds).order("id", { ascending: true }).range(pageStart, pageEnd))
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (enrollmentStudentsResult.error) {
      throw new Error(enrollmentStudentsResult.error.message);
    }
    if (schedulesResult.error) {
      throw new Error(schedulesResult.error.message);
    }

    const enrollmentStudents = enrollmentStudentsResult.data || [];
    const schedules = (schedulesResult.data || []) as EnrollmentSchedule[];

    const enrollmentStudentMap = new Map(
      enrollmentStudents.map((row) => [
        `${row.enrollment_id}:${row.student_id}`,
        row.id,
      ])
    );

    const teacherMap = new Map(teachers.map((teacher) => [teacher.id, teacher]));

    const assignedEnrollmentStudentIds = new Set(
      activeAssignments.map((assignment) => assignment.enrollment_student_id)
    );

    const activeAssignmentByEnrollmentStudent = new Map(
      activeAssignments.map((assignment) => [
        assignment.enrollment_student_id,
        assignment,
      ])
    );

    // Build each teacher's recurring occupied PHT slots so Daily Schedule
    // does not recommend a teacher who is already teaching another student.
    const assignedEsIds = [
      ...new Set(
        activeAssignments.map((assignment) => assignment.enrollment_student_id)
      ),
    ];

    const { data: assignedEnrollmentStudents, error: assignedEsError } =
      assignedEsIds.length
        ? await readAllPages((pageStart, pageEnd) => admin
            .from("enrollment_students")
            .select("id, enrollment_id, student_id, enrollments(status)", { count: "exact" })
            .in("id", assignedEsIds).order("id", { ascending: true }).range(pageStart, pageEnd))
        : { data: [], error: null };

    if (assignedEsError) throw new Error(assignedEsError.message);

    const assignedStudentIds = [
      ...new Set(
        (assignedEnrollmentStudents || []).map((row) => row.student_id)
      ),
    ];

    const assignedEnrollmentIds = [
      ...new Set(
        (assignedEnrollmentStudents || []).map((row) => row.enrollment_id)
      ),
    ];

    const [
      assignedSchedulesResult,
      assignedStudentsResult,
    ] = await Promise.all([
      assignedEnrollmentIds.length && assignedStudentIds.length
        ? readAllPages((pageStart, pageEnd) => admin
            .from("enrollment_schedules")
            .select("enrollment_id, student_id, day_of_week, schedule_time", { count: "exact" })
            .in("enrollment_id", assignedEnrollmentIds)
            .in("student_id", assignedStudentIds).order("id", { ascending: true }).range(pageStart, pageEnd))
        : Promise.resolve({ data: [], error: null }),
      assignedStudentIds.length
        ? readAllPages((pageStart, pageEnd) => admin
            .from("students")
            .select("id, timezone", { count: "exact" })
            .in("id", assignedStudentIds).order("id", { ascending: true }).range(pageStart, pageEnd))
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (assignedSchedulesResult.error) {
      throw new Error(assignedSchedulesResult.error.message);
    }
    if (assignedStudentsResult.error) {
      throw new Error(assignedStudentsResult.error.message);
    }

    const assignedTimezoneMap = new Map(
      (assignedStudentsResult.data || []).map((student) => [
        student.id,
        student.timezone,
      ])
    );

    const assignedEsMap = new Map(
      (assignedEnrollmentStudents || []).map((row) => [row.id, row])
    );

    const teacherOccupiedRecurring = new Map<string, Set<string>>();

    for (const assignment of activeAssignments) {
      const es = assignedEsMap.get(assignment.enrollment_student_id);
      if (!es) continue;

      const enrollmentRelation =
        Array.isArray(es.enrollments)
          ? es.enrollments[0]
          : es.enrollments;

      /*
       * A previous term may still have an assignment row marked active.
       * It must not block the same teacher from the student's renewed term.
       * Only assignments belonging to an active enrollment occupy recurring
       * teacher capacity.
       */
      if (
        !enrollmentRelation ||
        enrollmentRelation.status !== "active"
      ) {
        continue;
      }

      const studentTimezone = assignedTimezoneMap.get(es.student_id);
      const studentSchedules = (assignedSchedulesResult.data || []).filter(
        (schedule) =>
          schedule.enrollment_id === es.enrollment_id &&
          schedule.student_id === es.student_id
      );

      for (const schedule of studentSchedules) {
        // Use a representative date with the stored weekday. The existing
        // assignment system uses the same recurring timezone conversion model.
        const converted = (() => {
          const weekday = Number(schedule.day_of_week);
          const base = new Date(`${date}T12:00:00Z`);
          const delta = (weekday - base.getUTCDay() + 7) % 7;
          const studentDate = addDays(date, delta);
          return convertStudentTimeToPht(
            studentDate,
            schedule.schedule_time,
            studentTimezone
          );
        })();

        const key = `${getDayOfWeek(converted.date)}:${normalizeTime(
          converted.time
        )}`;

        if (!teacherOccupiedRecurring.has(assignment.teacher_id)) {
          teacherOccupiedRecurring.set(assignment.teacher_id, new Set());
        }
        teacherOccupiedRecurring.get(assignment.teacher_id)!.add(key);
      }
    }

    // Exact-date substitute occupancy.
    const substituteTeacherIds = [
      ...new Set(
        dailyLessons
          .map(({ lesson }) => lesson.substitute_teacher_id)
          .filter(Boolean)
      ),
    ] as string[];

    const exactSubOccupied = new Set(
      dailyLessons
        .filter(({ lesson }) => lesson.substitute_teacher_id)
        .map(
          ({ lesson, pht_time }) =>
            `${lesson.substitute_teacher_id}:${pht_time}`
        )
    );

    const items = dailyLessons
      .map(({ lesson, student, pht_date, pht_time }) => {
        const esId = enrollmentStudentMap.get(
          `${lesson.enrollment_id}:${lesson.student_id}`
        );

        const regularAssignment = esId
          ? activeAssignmentByEnrollmentStudent.get(esId)
          : null;

        const regularTeacher = regularAssignment
          ? teacherMap.get(regularAssignment.teacher_id) || null
          : null;

        const substituteTeacher = lesson.substitute_teacher_id
          ? teacherMap.get(lesson.substitute_teacher_id) || null
          : null;

        const recurringSchedules = schedules.filter(
          (schedule) =>
            schedule.enrollment_id === lesson.enrollment_id &&
            schedule.student_id === lesson.student_id
        );

        const regularCandidates = !regularTeacher && esId
          ? teachers.filter((teacher) => {
              const teacherBlocks = regularAvailability.filter(
                (block) => block.teacher_id === teacher.id
              );

              if (!teacherBlocks.length) return false;

              return recurringSchedules.every((schedule) => {
                const converted = (() => {
                  const weekday = Number(schedule.day_of_week);
                  const base = new Date(`${date}T12:00:00Z`);
                  const delta = (weekday - base.getUTCDay() + 7) % 7;
                  const studentDate = addDays(date, delta);
                  return convertStudentTimeToPht(
                    studentDate,
                    schedule.schedule_time,
                    student.timezone
                  );
                })();

                if (!converted.time) return false;

                const phtDay = getDayOfWeek(converted.date);
                const phtTime = normalizeTime(converted.time);

                const fitsAvailability = teacherBlocks.some(
                  (block) =>
                    block.day_of_week === phtDay &&
                    fitsBlock(phtTime, lesson.duration, block)
                );

                const occupied =
                  teacherOccupiedRecurring
                    .get(teacher.id)
                    ?.has(`${phtDay}:${phtTime}`) || false;

                return fitsAvailability && !occupied;
              });
            })
          : [];

        const substituteCandidates = regularTeacher
          ? teachers.filter((teacher) => {
              if (teacher.id === regularTeacher.id) return false;

              const day = getDayOfWeek(pht_date);

              const fitsRegular = regularAvailability.some(
                (block) =>
                  block.teacher_id === teacher.id &&
                  block.day_of_week === day &&
                  fitsBlock(pht_time, lesson.duration, block)
              );

              const fitsAdditional = additionalAvailability.some(
                (block) =>
                  block.teacher_id === teacher.id &&
                  block.availability_date === pht_date &&
                  fitsBlock(pht_time, lesson.duration, block)
              );

              if (!fitsRegular && !fitsAdditional) return false;

              const recurringOccupied =
                teacherOccupiedRecurring
                  .get(teacher.id)
                  ?.has(`${day}:${pht_time}`) || false;

              // Additional Availability explicitly re-opens an otherwise
              // recurring occupied slot for date-specific substitute work.
              if (recurringOccupied && !fitsAdditional) return false;

              if (exactSubOccupied.has(`${teacher.id}:${pht_time}`)) {
                return lesson.substitute_teacher_id === teacher.id;
              }

              return true;
            })
          : [];

        return {
          lesson_id: lesson.id,
          enrollment_id: lesson.enrollment_id,
          enrollment_student_id: esId || null,
          lesson_number: lesson.lesson_number,
          duration: lesson.duration,
          attendance_status: lesson.attendance_status,
          pht_date,
          pht_time,
          student: {
            id: student.id,
            student_number: student.student_number,
            full_name: student.full_name,
            preferred_name: student.preferred_name,
          },
          regular_teacher: regularTeacher,
          substitute_teacher: substituteTeacher,
          regular_candidates: regularCandidates,
          substitute_candidates: substituteCandidates,
        };
      })
      .sort((a, b) => a.pht_time.localeCompare(b.pht_time));

    // Welcome highlights use the same Manila schedule as the owner's daily view.
    if (new URL(request.url).searchParams.get("welcome") === "1") {
      const reply = (moment: string | null) => NextResponse.json({moment}, {headers:{"Cache-Control":"private, no-store"}});
      const teacher = "8e03f361-ba0d-4c4a-8f19-8807c3c73fff";
      const today = new Date(Date.now()+8*3600000).toISOString().slice(0,10);
      if (date !== today || !teachers.some(t=>t.id===teacher)) return reply(null);
      const [first, trials] = await Promise.all([
        admin.from("assessment_bookings").select("created_at")
          .gte("created_at",date.slice(0,4)+"-01-01T00:00:00+08:00")
          .order("created_at",{ascending:true}).limit(1),
        admin.from("assessment_bookings").select("id",{count:"exact",head:true})
          .eq("teacher_id",teacher).gte("assessment_date",addDays(date,-1)).lte("assessment_date",addDays(date,1))
          .eq("status","confirmed")
      ]);
      if (!first.error && first.data?.[0] && Date.parse(first.data[0].created_at)>=Date.parse(date+"T00:00:00+08:00")) return reply("first");
      const mine=items.filter(x=>(x.substitute_teacher ?? x.regular_teacher)?.id===teacher);
      if (!mine.length) {
        const uncertain=lessonRows.some(l=>!l.student_id || !l.schedule_time || !studentMap.get(l.student_id)?.timezone)
          || items.some(x=>!x.substitute_teacher && !x.regular_teacher);
        return reply(!uncertain && !trials.error && trials.count===0 ? "quiet" : null);
      }
      const blocks=[...regularAvailability.filter(b=>b.day_of_week===getDayOfWeek(date)),...additionalAvailability]
        .filter(b=>b.teacher_id===teacher);
      const busy=mine.filter(x=>["scheduled","completed","late_cancellation","no_show"].includes(x.attendance_status))
        .map(x=>[timeToMinutes(x.pht_time),timeToMinutes(x.pht_time)+x.duration]).sort((a,b)=>a[0]-b[0]);
      const full=blocks.length>0 && blocks.every(b=>{
        let cursor=timeToMinutes(b.start_time);
        const end=timeToMinutes(b.end_time);
        if(end<=cursor)return false;
        for(const [from,to] of busy){
          if(from>=end)break;
          if(from-cursor>=25)return false;
          cursor=Math.max(cursor,to);
        }
        return end-cursor<25;
      });
      return reply(full && busy.length ? "full" : null);
    }

    return NextResponse.json({
      date,
      classes: items,
      counts: {
        all: items.length,
        needs_regular: items.filter((item) => !item.regular_teacher).length,
        substituted: items.filter((item) => item.substitute_teacher).length,
        scheduled: items.filter(
          (item) => item.regular_teacher && !item.substitute_teacher
        ).length,
      },
    });
  } catch (error) {
    console.error("Daily schedule GET error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to load the daily schedule.",
      },
      { status: 500 }
    );
  }
}
