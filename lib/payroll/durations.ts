export const payrollDurations = [25, 30, 35, 40, 45, 50] as const;
export function supportsDuration(minutes: number) {
  return payrollDurations.some(value => value === minutes);
}

// Keep the existing tier rates. Prorate in centavos and round once per lesson.
export function payForDuration(tier: { rate_25: number; rate_50: number }, minutes: number) {
  if (!supportsDuration(minutes)) throw new Error("Unsupported payroll duration: " + minutes);
  const base = Number(minutes === 50 ? tier.rate_50 : tier.rate_25);
  if (!Number.isFinite(base) || base <= 0) throw new Error("Invalid payroll rate.");
  const cents = Math.round(base * 100);
  return (minutes === 50 ? cents : Math.round(cents * minutes / 25)) / 100;
}
