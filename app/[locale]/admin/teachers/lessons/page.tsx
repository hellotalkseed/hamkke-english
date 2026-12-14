"use client";

import PortalSignOut from "@/components/admin/PortalSignOut";

import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  FileText,
  Home,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import TeacherLessonModal from "@/components/admin/teacher-portal/TeacherLessonModal";

interface TeacherLesson {
  id: string;
  enrollment_id: string;
  enrollment_student_id: string;
  lesson_number: number;
  lesson_date: string;
  schedule_time: string | null;
  philippine_date: string;
  philippine_time: string | null;
  scheduled_at_philippine: string | null;
  student_timezone: string | null;
  duration: number;
  attendance_status: string;
  consumes_lesson: boolean;
  actual_teacher_id: string | null;
  is_substitute: boolean;
  student: {
    id: string;
    student_number: string | null;
    full_name: string | null;
    preferred_name: string | null;
    timezone: string | null;
  } | null;
  enrollment: {
    id: string;
    package_name: string | null;
    status: string;
  } | null;
}

interface TeacherAssessment {
  id: string;
  learner_type: "self" | "child";
  learner_name: string;
  preferred_name: string | null;
  learner_age: number | null;
  contact_name: string;
  email: string;
  english_level: string;
  learning_goal: string;
  notes: string | null;
  assessment_format: "audio" | "video";
  preferred_platform: string;
  timezone: string;
  assessment_date: string;
  assessment_time: string;
  philippine_date: string;
  philippine_time: string;
  scheduled_at_philippine: string;
  duration: number;
  status: "confirmed" | "completed" | "no_show";
  teacher_observation: string | null;
}

interface TeacherLessonsResponse {
  teacher: {
    id: string;
    full_name: string | null;
  };
  lessons: TeacherLesson[];
  assessments: TeacherAssessment[];
}

interface AvailabilityBlock {
  id: string;
  teacher_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  created_at?: string;
  updated_at?: string;
}

interface AvailabilityResponse {
  teacher: {
    id: string;
    full_name: string | null;
  };
  availability: AvailabilityBlock[];
}

interface TeacherLessonsPageProps {
  params: Promise<{
    locale: string;
  }>;
}

const DAYS = [
  { key: "sun", label: "Sun", dayOfWeek: 0 },
  { key: "mon", label: "Mon", dayOfWeek: 1 },
  { key: "tue", label: "Tue", dayOfWeek: 2 },
  { key: "wed", label: "Wed", dayOfWeek: 3 },
  { key: "thu", label: "Thu", dayOfWeek: 4 },
  { key: "fri", label: "Fri", dayOfWeek: 5 },
  { key: "sat", label: "Sat", dayOfWeek: 6 },
];

const START_HOUR = 5;
const END_HOUR = 24;

const INTERVAL_MINUTES = 30;
const INTERVAL_HEIGHT = 42;

const START_MINUTES = START_HOUR * 60;
const END_MINUTES = END_HOUR * 60;

const INTERVALS = Array.from(
  {
    length:
      (END_MINUTES - START_MINUTES) /
      INTERVAL_MINUTES,
  },
  (_, index) => index
);

function getStartOfWeek(date: Date) {
  const result = new Date(date);

  result.setHours(0, 0, 0, 0);

  const day = result.getDay();

  result.setDate(
    result.getDate() - day
  );

  return result;
}

function addDays(
  date: Date,
  amount: number
) {
  const result = new Date(date);

  result.setDate(
    result.getDate() + amount
  );

  return result;
}

function dateKey(date: Date) {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatWeekRange(date: Date) {
  const start =
    getStartOfWeek(date);

  const end = addDays(
    start,
    6
  );

  const startText =
    start.toLocaleDateString(
      "en-US",
      {
        month: "short",
        day: "numeric",
      }
    );

  const endText =
    end.toLocaleDateString(
      "en-US",
      {
        month: "short",
        day: "numeric",
        year: "numeric",
      }
    );

  return `${startText} – ${endText}`;
}

function formatTime(
  time: string
) {
  const [hourString, minuteString] =
    time.split(":");

  const hour = Number(hourString);
  const minute = Number(minuteString);

  if (
    !Number.isFinite(hour) ||
    !Number.isFinite(minute)
  ) {
    return time;
  }

  const period =
    hour >= 12 ? "PM" : "AM";

  const displayHour =
    hour % 12 || 12;

  return `${displayHour}:${String(
    minute
  ).padStart(2, "0")} ${period}`;
}

function formatInterval(index: number) {
  const totalMinutes =
    START_MINUTES +
    index * INTERVAL_MINUTES;

  const hour = Math.floor(
    totalMinutes / 60
  );

  const minute =
    totalMinutes % 60;

  return formatTime(
    `${String(hour).padStart(
      2,
      "0"
    )}:${String(minute).padStart(
      2,
      "0"
    )}`
  );
}

function formatDayDate(date: Date) {
  return date.toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
    }
  );
}

function timeToMinutes(
  value: string
) {
  const [hourString, minuteString] =
    value.split(":");

  const hour = Number(hourString);
  const minute = Number(minuteString);

  if (
    !Number.isFinite(hour) ||
    !Number.isFinite(minute)
  ) {
    return null;
  }

  return (
    hour * 60 +
    minute
  );
}

function getLessonStartMinutes(
  lesson: TeacherLesson
) {
  if (!lesson.philippine_time) {
    return null;
  }

  return timeToMinutes(
    lesson.philippine_time
  );
}

function getAssessmentStartMinutes(
  assessment: TeacherAssessment
) {
  return timeToMinutes(
    assessment.philippine_time
  );
}

function getAssessmentStatusClass(status: string) {
  switch (status) {
    case "completed":
      return "border-[#AFC7B2] bg-[#E2EBDD] text-[#4F6F54] hover:border-[#97B39B] hover:bg-[#D9E5D6]";
    case "no_show":
      return "border-[#D6AAA4] bg-[#F3D9D5] text-[#8A5C56] hover:border-[#C8958E] hover:bg-[#EDCFCA]";
    default:
      return "border-[#91AD94] bg-[#DCE8DA] text-[#45634A] hover:border-[#7F9D83] hover:bg-[#D2E1D0]";
  }
}

function getAssessmentStatusLabel(status: string) {
  switch (status) {
    case "completed":
      return "Done";
    case "no_show":
      return "No-show";
    default:
      return "Confirmed";
  }
}

function getLessonStatusClass(status: string) {
  switch (status) {
    case "completed":
      return "border-[#B7B7E2] bg-[#ECEBFA] text-[#5F5F8F] hover:border-[#9FA0D3] hover:bg-[#E3E2F5]";

    case "no_show":
      return "border-[#D6AAA4] bg-[#F3D9D5] text-[#8A5C56] hover:border-[#C8958E] hover:bg-[#EDCFCA]";

    case "late_cancellation":
      return "border-[#D7B78C] bg-[#F4E3CF] text-[#80664A] hover:border-[#C7A374] hover:bg-[#EED8BD]";

    case "student_cancelled_rescheduled":
    case "student_cancelled_credit":
    case "unexpected_circumstance":
    case "teacher_cancelled":
      return "border-[#CFD2CC] bg-[#ECEEEA] text-[#6F736C] hover:border-[#BDC1BA] hover:bg-[#E4E7E1]";

    default:
      return "border-[#D9BE6A] bg-[#F3E8B8] text-[#665A31] hover:border-[#C9AA4D] hover:bg-[#EDDFA7]";
  }
}

function getLessonStatusLabel(status: string) {
  switch (status) {
    case "completed":
      return "Done";
    case "no_show":
      return "No-show";
    case "late_cancellation":
      return "Late cancel";
    case "student_cancelled_rescheduled":
      return "Rescheduled";
    case "student_cancelled_credit":
      return "Credit";
    case "unexpected_circumstance":
      return "Unexpected";
    case "teacher_cancelled":
      return "Teacher cancelled";
    default:
      return "Scheduled";
  }
}

const portalNav = (locale: string) => [
  { label: "Home", href: `/${locale}/admin/teachers`, icon: Home },
  { label: "My Lessons", href: `/${locale}/admin/teachers/lessons`, icon: BookOpen },
  { label: "My Students", href: `/${locale}/admin/teachers/students`, icon: Users },
  { label: "Progress Reports", href: `/${locale}/admin/teachers/progress-reports`, icon: FileText },
  { label: "Availability", href: `/${locale}/admin/teachers/availability`, icon: CalendarDays },
  { label: "My Profile", href: `/${locale}/admin/teachers/profile`, icon: UserRound },
  { label: "Teacher Agreement", href: `/${locale}/admin/teachers/agreement`, icon: FileText },
  { label: "Payroll", href: `/${locale}/admin/teachers/payroll`, icon: Wallet },
];

export default function TeacherLessonsPage({
  params,
}: TeacherLessonsPageProps) {
  const { locale } = use(params);

  const [data, setData] =
    useState<TeacherLessonsResponse | null>(
      null
    );

  const [availability, setAvailability] =
    useState<AvailabilityBlock[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);

  const [currentWeek, setCurrentWeek] =
    useState(() =>
      getStartOfWeek(new Date())
    );

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError(null);

        const [
          lessonsResponse,
          availabilityResponse,
        ] = await Promise.all([
          fetch(
            "/api/admin/teachers/lessons",
            {
              method: "GET",
              cache: "no-store",
            }
          ),
          fetch(
            "/api/admin/teachers/availability",
            {
              method: "GET",
              cache: "no-store",
            }
          ),
        ]);

        const lessonsResult =
          await lessonsResponse.json();

        const availabilityResult =
          await availabilityResponse.json();

        if (!lessonsResponse.ok) {
          throw new Error(
            lessonsResult.error ||
              "Failed to load lessons."
          );
        }

        if (!availabilityResponse.ok) {
          throw new Error(
            availabilityResult.error ||
              "Failed to load teacher availability."
          );
        }

        setData(
          lessonsResult
        );

        setAvailability(
          availabilityResult.availability ??
            []
        );
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading the teacher calendar."
        );
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const lessons =
    data?.lessons ?? [];

  const assessments =
    data?.assessments ?? [];

  const weekDays = useMemo(() => {
    const start =
      getStartOfWeek(currentWeek);

    return DAYS.map(
      (day, index) => ({
        ...day,
        date: addDays(
          start,
          index
        ),
      })
    );
  }, [currentWeek]);

  const weekStart =
    getStartOfWeek(currentWeek);

  const weekEnd = addDays(
    weekStart,
    6
  );

  const visibleLessons =
    useMemo(() => {
      const startKey =
        dateKey(weekStart);

      const endKey =
        dateKey(weekEnd);

      return lessons.filter(
        (lesson) =>
          lesson.philippine_date >=
            startKey &&
          lesson.philippine_date <=
            endKey
      );
    }, [
      lessons,
      weekStart,
      weekEnd,
    ]);

  const visibleAssessments =
    useMemo(() => {
      const startKey =
        dateKey(weekStart);

      const endKey =
        dateKey(weekEnd);

      return assessments.filter(
        (assessment) =>
          assessment.philippine_date >=
            startKey &&
          assessment.philippine_date <=
            endKey
      );
    }, [
      assessments,
      weekStart,
      weekEnd,
    ]);

  function goToPreviousWeek() {
    setCurrentWeek((current) =>
      addDays(current, -7)
    );
  }

  function goToNextWeek() {
    setCurrentWeek((current) =>
      addDays(current, 7)
    );
  }

  function goToToday() {
    setCurrentWeek(
      getStartOfWeek(new Date())
    );
  }

  function getLessonsForDay(
    dayDate: Date
  ) {
    const key = dateKey(dayDate);

    return visibleLessons.filter(
      (lesson) =>
        lesson.philippine_date ===
        key
    );
  }

  function getAssessmentsForDay(
    dayDate: Date
  ) {
    const key = dateKey(dayDate);

    return visibleAssessments.filter(
      (assessment) =>
        assessment.philippine_date ===
        key
    );
  }

  function isSlotAvailable(
    dayOfWeek: number,
    slotStartMinutes: number
  ) {
    const slotEndMinutes =
      slotStartMinutes +
      INTERVAL_MINUTES;

    const blocks =
      availability.filter(
        (block) =>
          block.day_of_week ===
          dayOfWeek
      );

    if (blocks.length === 0) {
      return false;
    }

    return blocks.some(
      (block) => {
        const start =
          timeToMinutes(
            block.start_time
          );

        const end =
          timeToMinutes(
            block.end_time
          );

        if (
          start === null ||
          end === null
        ) {
          return false;
        }

        return (
          slotStartMinutes >=
            start &&
          slotEndMinutes <= end
        );
      }
    );
  }

  function getDayAvailabilityClass(
    dayOfWeek: number,
    interval: number
  ) {
    const slotStartMinutes =
      START_MINUTES +
      interval * INTERVAL_MINUTES;

    const available =
      isSlotAvailable(
        dayOfWeek,
        slotStartMinutes
      );

    return available
      ? "bg-[#E4F0E3]"
      : "bg-[#F3D9D5]";
  }

  function getLessonPosition(
    lesson: TeacherLesson
  ) {
    const startMinutes =
      getLessonStartMinutes(
        lesson
      );

    if (startMinutes === null) {
      return null;
    }

    const top =
      ((startMinutes -
        START_MINUTES) /
        INTERVAL_MINUTES) *
      INTERVAL_HEIGHT;

    const height = Math.max(
      38,
      (lesson.duration /
        INTERVAL_MINUTES) *
        INTERVAL_HEIGHT
    );

    if (
      startMinutes <
        START_MINUTES ||
      startMinutes >=
        END_MINUTES
    ) {
      return null;
    }

    return {
      top,
      height,
    };
  }

  function getAssessmentPosition(
    assessment: TeacherAssessment
  ) {
    const startMinutes =
      getAssessmentStartMinutes(
        assessment
      );

    if (startMinutes === null) {
      return null;
    }

    const top =
      ((startMinutes -
        START_MINUTES) /
        INTERVAL_MINUTES) *
      INTERVAL_HEIGHT;

    const height = Math.max(
      38,
      (assessment.duration /
        INTERVAL_MINUTES) *
        INTERVAL_HEIGHT
    );

    if (
      startMinutes <
        START_MINUTES ||
      startMinutes >=
        END_MINUTES
    ) {
      return null;
    }

    return {
      top,
      height,
    };
  }

  const Sidebar = () => {
    const teacherName = data?.teacher?.full_name || "Teacher";
    const firstName = teacherName.trim().split(/\s+/)[0] || "T";
    return (
      <aside className="lg:sticky lg:top-0 lg:h-screen lg:self-start lg:overflow-y-auto hidden w-[250px] shrink-0 border-r border-[#E4DDD4] bg-[#F4F1EC] px-5 py-7 lg:flex lg:flex-col">
        <div className="block">
          <p className="font-sans text-[14px] font-semibold tracking-[0.16em] text-[#5F7F63]">HAMKKE │ 함께</p>
          <p className="mt-1 font-serif text-[13px] text-[#6F8F72]">Teacher Portal</p>
        </div>
        <nav className="mt-9 space-y-1.5">
          {portalNav(locale).map(({ label, href, icon: Icon }) => (
            <Link key={label} href={href} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 font-sans text-[14px] transition ${label === "My Lessons" ? "bg-[#E2EBDD] font-medium text-[#49614D]" : "text-[#5F5C57] hover:bg-[#ECE8E2]"}`}>
              <Icon size={16} strokeWidth={1.6} />{label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto border-t border-[#DED7CF] pt-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E2EBDD] font-serif text-[#55705A]">{firstName.charAt(0)}</div>
            <div className="min-w-0"><p className="truncate font-sans text-[13px] font-medium">{teacherName}</p><p className="text-[11px] text-[#8A857E]">Teacher</p></div>
          </div>
        </div>
      <PortalSignOut locale={locale} /></aside>
    );
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF8F5]"><div className="mx-auto flex min-h-screen max-w-[1500px]"><Sidebar /><section className="min-w-0 flex-1 px-5 py-7 sm:px-8 lg:px-10 lg:py-9"><div className="mx-auto max-w-7xl">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e5ece4] text-[#6f8f72]">
              <BookOpen
                size={20}
                strokeWidth={1.8}
              />
            </div>

            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-[0.16em] text-[#8a8c86]">
                Teacher
              </p>

              <h1 className="text-3xl font-semibold tracking-tight text-[#30332f]">
                My Lessons
              </h1>
            </div>
          </div>

          <div className="mt-10 border-y border-[#dcd8d2] bg-[#fffefa] p-12 text-center">
            <p className="text-sm text-[#777a74]">
              Loading your lessons...
            </p>
          </div>
        </div>
        </section>
      </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-[#FAF8F5]"><div className="mx-auto flex min-h-screen max-w-[1500px]"><Sidebar /><section className="min-w-0 flex-1 px-5 py-7 sm:px-8 lg:px-10 lg:py-9"><div className="mx-auto max-w-7xl">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e5ece4] text-[#6f8f72]">
              <BookOpen
                size={20}
                strokeWidth={1.8}
              />
            </div>

            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-[0.16em] text-[#8a8c86]">
                Teacher
              </p>

              <h1 className="text-3xl font-semibold tracking-tight text-[#30332f]">
                My Lessons
              </h1>
            </div>
          </div>

          <div className="mt-10 border border-[#e6d6d1] bg-[#fffaf8] px-5 py-4">
            <p className="text-sm text-[#a45f58]">
              {error}
            </p>
          </div>
        </div>
        </section>
      </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF8F5] text-[#292929]">
      <div className="mx-auto flex min-h-screen max-w-[1500px]">
        <Sidebar />
        <section className="min-w-0 flex-1 px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
      <div className="mx-auto max-w-7xl">
        <div className="mb-9">
          <div className="mb-7 flex items-center justify-between lg:hidden"><div className="font-sans text-[13px] font-semibold tracking-[0.14em] text-[#5F7F63]">HAMKKE │ 함께</div></div>
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.16em] text-[#6F8F72]">Teacher Portal</p>
          <h1 className="mt-3 font-serif text-[38px] font-normal tracking-[-0.03em] sm:text-[46px]">My Lessons</h1>
          <p className="mt-2 font-serif text-[17px] text-[#74716B]">View your weekly teaching schedule and class records.</p>
          <a href={`/${locale}/availability-print`} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex rounded-full bg-[#53765F] px-5 py-3 text-sm font-medium text-white hover:bg-[#365844]">Print availability</a>
        </div>

        <div className="mb-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#8a8c86]">
              Weekly Schedule
            </p>

            <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#30332f]">
              {formatWeekRange(
                currentWeek
              )}
            </h2>

            <p className="mt-1.5 text-xs text-[#898b85]">
              Philippine Time · Asia/Manila
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goToToday}
              className="border border-[#d9ddd5] bg-[#fffefa] px-4 py-2 text-sm font-medium text-[#596057] transition-colors hover:bg-[#eef2ed] hover:text-[#6f8f72]"
            >
              Today
            </button>

            <div className="flex overflow-hidden border border-[#d9ddd5] bg-[#fffefa]">
              <button
                type="button"
                onClick={
                  goToPreviousWeek
                }
                aria-label="Previous week"
                className="flex h-9 w-9 items-center justify-center border-r border-[#e4e6e0] text-[#73766f] transition-colors hover:bg-[#eef2ed] hover:text-[#6f8f72]"
              >
                <ChevronLeft
                  size={18}
                  strokeWidth={1.7}
                />
              </button>

              <button
                type="button"
                onClick={
                  goToNextWeek
                }
                aria-label="Next week"
                className="flex h-9 w-9 items-center justify-center text-[#73766f] transition-colors hover:bg-[#eef2ed] hover:text-[#6f8f72]"
              >
                <ChevronRight
                  size={18}
                  strokeWidth={1.7}
                />
              </button>
            </div>
          </div>
        </div>

        {lessons.length === 0 &&
        assessments.length === 0 &&
        availability.length === 0 ? (
          <div className="border-y border-[#dcd8d2] bg-[#fffefa] p-12 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#e9eee8] text-[#6f8f72]">
              <BookOpen
                size={21}
                strokeWidth={1.7}
              />
            </div>

            <h2 className="text-lg font-medium text-[#30332f]">
              No lessons or assessments yet
            </h2>

            <p className="mt-1.5 text-sm text-[#858780]">
              Your assigned lessons and Free Assessments will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[20px] border border-[#E7DDD1] bg-white shadow-[0_8px_30px_rgba(70,65,58,0.035)]">
            <div className="min-w-[980px]">
              <div className="grid grid-cols-[78px_repeat(7,minmax(0,1fr))] border-b border-[#dcd8d2] bg-[#faf8f5]">
                <div className="border-r border-[#e4e1dc]" />

                {weekDays.map(
                  (day) => {
                    const isToday =
                      dateKey(
                        day.date
                      ) ===
                      dateKey(
                        new Date()
                      );

                    return (
                      <div
                        key={day.key}
                        className={`border-r border-[#e4e1dc] px-2 py-3 text-center last:border-r-0 ${
                          isToday
                            ? "bg-[#f1f4ee]"
                            : ""
                        }`}
                      >
                        <p
                          className={`text-[10px] font-medium uppercase tracking-[0.16em] ${
                            isToday
                              ? "text-[#6f8f72]"
                              : "text-[#8b8d87]"
                          }`}
                        >
                          {day.label}
                        </p>

                        <p
                          className={`mt-1 text-xs font-medium ${
                            isToday
                              ? "text-[#55725a]"
                              : "text-[#666a63]"
                          }`}
                        >
                          {formatDayDate(
                            day.date
                          )}
                        </p>
                      </div>
                    );
                  }
                )}
              </div>

              <div className="grid grid-cols-[78px_repeat(7,minmax(0,1fr))]">
                <div className="border-r border-[#e4e1dc] bg-[#faf8f5]">
                  {INTERVALS.map(
                    (interval) => (
                      <div
                        key={interval}
                        className="flex h-[42px] items-center justify-end border-b border-[#e9e6e1] pr-2"
                      >
                        <span className="text-[10px] font-medium tabular-nums text-[#999b95]">
                          {formatInterval(
                            interval
                          )}
                        </span>
                      </div>
                    )
                  )}
                </div>

                {weekDays.map(
                  (day) => {
                    const dayLessons =
                      getLessonsForDay(
                        day.date
                      );

                    const dayAssessments =
                      getAssessmentsForDay(
                        day.date
                      );

                    const isToday =
                      dateKey(
                        day.date
                      ) ===
                      dateKey(
                        new Date()
                      );

                    return (
                      <div
                        key={day.key}
                        className={`relative border-r border-[#e4e1dc] last:border-r-0 ${
                          isToday
                            ? "bg-[#fcfdf9]"
                            : ""
                        }`}
                      >
                        {INTERVALS.map(
                          (interval) => {
                            const availabilityClass =
                              getDayAvailabilityClass(
                                day.dayOfWeek,
                                interval
                              );

                            return (
                              <div
                                key={interval}
                                className={`relative h-[42px] border-b border-[#e9e6e1] p-[3px] ${availabilityClass}`}
                              />
                            );
                          }
                        )}

                        {dayLessons.map(
                          (lesson) => {
                            const position =
                              getLessonPosition(
                                lesson
                              );

                            if (
                              !position
                            ) {
                              return null;
                            }

                            const studentName =
                              lesson
                                .student
                                ?.preferred_name ||
                              lesson
                                .student
                                ?.full_name ||
                              "Student";

                            return (
                              <button
                                type="button"
                                key={lesson.id}
                                onClick={() => setSelectedLessonId(lesson.id)}
                                aria-label={`Open lesson ${lesson.lesson_number} for ${studentName}`}
                                className={`group absolute left-1 right-1 z-20 overflow-hidden border px-2 py-1.5 transition-colors ${getLessonStatusClass(
                                  lesson.attendance_status
                                )}`}
                                style={{
                                  top:
                                    position.top +
                                    3,
                                  height:
                                    position.height -
                                    6,
                                }}
                              >
                                <p className="truncate text-[11px] leading-tight">
                                  <span className="font-bold">
                                    {lesson.is_substitute
                                      ? "SUB · "
                                      : ""}
                                    {studentName}
                                  </span>
                                  {" / "}
                                  Lesson{" "}
                                  {
                                    lesson.lesson_number
                                  }{" "}
                                  ·{" "}
                                  {
                                    lesson.duration
                                  }{" "}
                                  min.
                                  {" · "}
                                  <span className="font-semibold">
                                    {getLessonStatusLabel(
                                      lesson.attendance_status
                                    )}
                                  </span>
                                </p>
                              </button>
                            );
                          }
                        )}

                        {dayAssessments.map(
                          (assessment) => {
                            const position =
                              getAssessmentPosition(
                                assessment
                              );

                            if (!position) {
                              return null;
                            }

                            const learnerName =
                              assessment.preferred_name ||
                              assessment.learner_name ||
                              "Learner";

                            return (
                              <Link
                                key={`assessment-${assessment.id}`}
                                href={`/${locale}/admin/teachers/assessments/${assessment.id}`}
                                aria-label={`Open Free Assessment for ${learnerName}`}
                                className={`group absolute left-1 right-1 z-30 overflow-hidden border px-2 py-1.5 transition-colors ${getAssessmentStatusClass(
                                  assessment.status
                                )}`}
                                style={{
                                  top:
                                    position.top +
                                    3,
                                  height:
                                    position.height -
                                    6,
                                }}
                              >
                                <p className="truncate text-[10px] font-bold uppercase tracking-[0.08em]">
                                  Assessment · {learnerName}
                                </p>

                                <p className="mt-0.5 truncate text-[10px] leading-tight">
                                  {assessment.duration} min. ·{" "}
                                  <span className="font-semibold">
                                    {getAssessmentStatusLabel(
                                      assessment.status
                                    )}
                                  </span>
                                </p>
                              </Link>
                            );
                          }
                        )}
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          </div>
        )}

        {(lessons.length > 0 ||
          assessments.length > 0 ||
          availability.length > 0) && (
          <div className="mt-4 border-t border-[#e2dfda] pt-4">
            <div className="flex flex-col gap-4 text-[11px] tracking-wide text-[#777a74] lg:flex-row lg:items-start lg:justify-between">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 border border-[#B7CDB5] bg-[#E4F0E3]" />

                  <div className="flex items-baseline gap-1.5">
                    <span className="font-medium text-[#62675f]">
                      Available
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 border border-[#91AD94] bg-[#DCE8DA]" />

                  <div className="flex items-baseline gap-1.5">
                    <span className="font-medium text-[#62675f]">
                      Free Assessment
                    </span>

                    <span className="text-[10px] text-[#a0a29c]">
                      30 min.
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 border border-[#D9BE6A] bg-[#F3E8B8]" />

                  <div className="flex items-baseline gap-1.5">
                    <span className="font-medium text-[#62675f]">
                      Scheduled
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 border border-[#B7B7E2] bg-[#ECEBFA]" />

                  <div className="flex items-baseline gap-1.5">
                    <span className="font-medium text-[#62675f]">
                      Completed
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 border border-[#D6AAA4] bg-[#F3D9D5]" />

                  <div className="flex items-baseline gap-1.5">
                    <span className="font-medium text-[#62675f]">
                      No-show
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 border border-[#D7B78C] bg-[#F4E3CF]" />

                  <div className="flex items-baseline gap-1.5">
                    <span className="font-medium text-[#62675f]">
                      Late cancellation
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 border border-[#CFD2CC] bg-[#ECEEEA]" />

                  <div className="flex items-baseline gap-1.5">
                    <span className="font-medium text-[#62675f]">
                      Adjusted / Cancelled
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 border border-[#D2AAA4] bg-[#F3D9D5]" />

                  <div className="flex items-baseline gap-1.5">
                    <span className="font-medium text-[#62675f]">
                      Unavailable
                    </span>
                  </div>
                </div>
              </div>

              <div className="shrink-0 space-y-1 text-left text-[10px] leading-relaxed text-[#969891] lg:text-right">
                <p>
                  Schedule shown in Philippine Time.
                </p>

                <p>
                  Student schedules remain stored in their own timezone.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
        </section>
      </div>
      <TeacherLessonModal locale={locale} lessonId={selectedLessonId} onClose={() => setSelectedLessonId(null)} />
    </main>
  );
}
