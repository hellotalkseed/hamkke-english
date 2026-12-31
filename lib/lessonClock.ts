import { scheduleInstant } from "./payroll/lessonRates";

function parts(timestamp: number, timeZone: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(timestamp).map(part => [part.type, part.value]));
  return {date: [p.year, p.month, p.day].join("-"), time: p.hour + ":" + p.minute};
}
export function convertStudentTimeToPht(date: string, time: string | null, zone: string | null) {
  if (!time || !zone) return {date, time: null};
  try { return parts(scheduleInstant(date, time, zone), "Asia/Manila"); }
  catch { return {date, time: null}; }
}
export function convertStudentTimeToPhilippineTime(date: string, time: string | null, zone: string | null) {
  const p = convertStudentTimeToPht(date, time, zone);
  return {philippineDate:p.date, philippineTime:p.time, scheduledAtPhilippine:p.time ? p.date+"T"+p.time+":00" : null};
}
export function convertPhilippineTimeToStudentTime(date: string, time: string, zone: string | null) {
  if (!zone) throw new Error("Missing student time zone.");
  const instant = scheduleInstant(date,time,"Asia/Manila");
  const local = parts(instant,zone);
  if (scheduleInstant(local.date,local.time,zone) !== instant) throw new Error("Ambiguous lesson time.");
  return {studentDate:local.date, studentTime:local.time};
}
export function lessonClockLabel(time: string) {
  const h = Number(time.slice(0,2));
  return (h % 12 || 12) + ":" + time.slice(3,5) + (h < 12 ? " AM" : " PM");
}
