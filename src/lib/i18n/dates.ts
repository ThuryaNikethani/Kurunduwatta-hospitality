// Dates and times in the visitor's language, safe in the browser.
//
// Chrome on Windows and Android has no Sinhala date names and quietly writes English
// ("Fri, December 18, 2026"), so Sinhala dates always use the names below, in Sinhala order:
// "2026 දෙසැම්බර් 18, සිකු". Always, not only in such browsers, so the page the server sends and
// the one the browser draws read the same.
const months = ["ජනවාරි", "පෙබරවාරි", "මාර්තු", "අප්‍රේල්", "මැයි", "ජූනි", "ජූලි", "අගෝස්තු", "සැප්තැම්බර්", "ඔක්තෝබර්", "නොවැම්බර්", "දෙසැම්බර්"];
const shortMonths = ["ජන", "පෙබ", "මාර්තු", "අප්‍රේල්", "මැයි", "ජූනි", "ජූලි", "අගෝ", "සැප්", "ඔක්", "නොවැ", "දෙසැ"];
const days = ["ඉරිදා", "සඳුදා", "අඟහරුවාදා", "බදාදා", "බ්‍රහස්පතින්දා", "සිකුරාදා", "සෙනසුරාදා"];
const shortDays = ["ඉරිදා", "සඳුදා", "අඟහ", "බදාදා", "බ්‍රහස්", "සිකු", "සෙන"];
const weekdayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function localDate(date: Date, locale: string, options: Intl.DateTimeFormatOptions): string {
  if (!locale.startsWith("si")) return date.toLocaleString(locale, options);
  const zone = { timeZone: options.timeZone };
  const parts = new Intl.DateTimeFormat("en-GB", { ...options, hour12: false }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value;
  const month = Number(new Intl.DateTimeFormat("en-GB", { ...zone, month: "numeric" }).format(date)) - 1;
  const weekday = weekdayIndex.indexOf(new Intl.DateTimeFormat("en-US", { ...zone, weekday: "short" }).format(date));
  const monthText = part("month");
  const monthName = !monthText ? undefined : /^\d+$/.test(monthText) ? monthText : options.month === "long" ? months[month] : shortMonths[month];
  const day = [part("year"), monthName, part("day")].filter(Boolean).join(" ");
  const weekdayName = part("weekday") ? (options.weekday === "long" ? days : shortDays)[weekday] : undefined;
  const time = part("hour") ? `${part("hour")}:${part("minute") ?? "00"}` : undefined;
  return [[day, weekdayName].filter(Boolean).join(", "), time].filter(Boolean).join(" ");
}
