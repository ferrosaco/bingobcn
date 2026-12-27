import { translate, type Lang } from "@/i18n/translate";

export function relativeTime(iso: string, lang: Lang = "es", now = Date.now()): string {
  const elapsed = Math.max(0, now - new Date(iso).getTime());
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const month = 30 * day;
  const year = 365 * day;

  const units: { size: number; one: "time.year" | "time.month" | "time.day" | "time.hour" | "time.minuteUnit"; many: "time.years" | "time.months" | "time.days" | "time.hours" | "time.minutes" }[] = [
    { size: year, one: "time.year", many: "time.years" },
    { size: month, one: "time.month", many: "time.months" },
    { size: day, one: "time.day", many: "time.days" },
    { size: hour, one: "time.hour", many: "time.hours" },
    { size: minute, one: "time.minuteUnit", many: "time.minutes" },
  ];

  if (elapsed < minute) return translate(lang, "time.minute");
  for (const unit of units) {
    if (elapsed >= unit.size) {
      const count = Math.floor(elapsed / unit.size);
      return translate(lang, count === 1 ? "time.agoOne" : "time.agoMany", {
        count,
        unit: translate(lang, count === 1 ? unit.one : unit.many),
      });
    }
  }
  return translate(lang, "time.minute");
}
