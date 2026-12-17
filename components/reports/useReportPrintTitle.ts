"use client";

import { useEffect } from "react";

function clean(text: string) {
  return Array.from(text.normalize("NFC").replace(/[<>:"/\\|?*]/g, " ")
    .replace(/[\p{Cc}\p{Cf}]/gu, " ").replace(/\s+/g, " ").trim())
    .slice(0, 90).join("").replace(/[. ]+$/, "");
}

export function reportTitle(student: string, completedAt: string | null | undefined, enrollment: string) {
  const date = completedAt ? new Date(completedAt) : null;
  const period = date && Number.isFinite(date.getTime())
    ? date.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "Asia/Manila" })
    : clean(enrollment);
  return ["Hamkke English", clean(student) || "Student", "End-of-Term Report", period].filter(Boolean).join(" - ");
}

export function useReportPrintTitle(student: string, completedAt: string | null | undefined, enrollment: string) {
  useEffect(() => {
    const title = reportTitle(student, completedAt, enrollment);
    let previous: string | undefined;
    function prepare() {
      previous ??= document.title;
      document.title = title;
    }
    function restore() {
      if (previous !== undefined && document.title === title) document.title = previous;
      previous = undefined;
    }
    window.addEventListener("beforeprint", prepare);
    window.addEventListener("afterprint", restore);
    return () => {
      window.removeEventListener("beforeprint", prepare);
      window.removeEventListener("afterprint", restore);
      restore();
    };
  }, [student, completedAt, enrollment]);
}
