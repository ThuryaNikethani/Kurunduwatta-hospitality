import { localDate } from "@/lib/i18n/dates";

// "2026-11-14" -> "Sat, 14 Nov 2026" (UTC, so server and browser render the same text).
// locale: another language, e.g. "si-LK" for the Sinhala admin screens.
export function formatDate(iso: string, locale = "en-GB") {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return localDate(date, locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// "2026-11-14" -> "Sat" (or the weekday in another language)
export function weekdayLabel(iso: string, locale = "en-GB") {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return localDate(date, locale, { weekday: "short", timeZone: "UTC" });
}

// Adds days to a YYYY-MM-DD date.
export function addDays(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
