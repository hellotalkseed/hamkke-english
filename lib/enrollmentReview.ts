import { scheduleInstant } from "./payroll/lessonRates";
import { lessonConsumesPackage, type EnrollmentLessonUsage } from "./enrollmentLessonUsage";

type Slot = EnrollmentLessonUsage & {
  enrollment_id: string; student_id: string | null;
  lesson_date: string; schedule_time: string | null; duration: number | null;
};

export function enrollmentReview(
  students: {id: string; timezone: string | null; full_name: string; preferred_name: string | null}[],
  terms: {id: string; student_id: string | null; status: string | null; number_of_lessons: number | null; enrollment_number: string}[],
  members: {enrollment_id: string; student_id: string}[],
  now: number
) {
  const people = new Map(students.map(s => [s.id, s]));
  const active = new Map(terms.filter(t => t.status === "active").map(t => [t.id, t]));
  const ids = new Map<string, Set<string>>();
  for (const term of active.values()) ids.set(term.id, new Set(term.student_id ? [term.student_id] : []));
  for (const m of members) ids.get(m.enrollment_id)?.add(m.student_id);
  const covered = new Set<string>();
  const uncertain = new Set<string>();
  const used = new Map<string, number>();
  return {
    add(l: Slot) {
      const key = l.enrollment_id;
      if (lessonConsumesPackage(l)) {
        used.set(key, (used.get(key) ?? 0) + 1);
        return;
      }
      if (!active.has(key) || covered.has(key)) return;
      if (l.attendance_status === "frozen") { covered.add(key); return; }
      if (l.attendance_status !== "scheduled" && l.resolution !== "rescheduled" &&
          l.attendance_status !== "student_cancelled_rescheduled") return;
      const participants = ids.get(key)!;
      const person = l.student_id ?? (participants.size === 1 ? [...participants][0] : null);
      const zone = person && people.get(person)?.timezone;
      if (!zone || !l.schedule_time) { uncertain.add(key); return; }
      try {
        const start = scheduleInstant(l.lesson_date, l.schedule_time, zone);
        if (start + Math.max(0, l.duration ?? 0) * 60000 > now) covered.add(key);
      } catch { uncertain.add(key); }
    },
    used,
    warnings() {
      return [...active.values()].flatMap(t => {
        const left = (t.number_of_lessons ?? 0) - (used.get(t.id) ?? 0);
        if (left <= 0 || covered.has(t.id)) return [];
        const participants = [...ids.get(t.id)!].flatMap(id => people.get(id) ?? []);
        return [{ id: t.id, number: t.enrollment_number, left, uncertain: uncertain.has(t.id),
          studentId: participants[0]?.id, names: participants.map(s => s.preferred_name || s.full_name).join(" & ") }];
      });
    },
  };
}
