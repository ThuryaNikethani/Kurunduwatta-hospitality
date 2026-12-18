// Activity times (safe to import in the browser). Activities with a `slotMinutes` are booked
// for a day and a start time; the rest (e.g. the tea factory visit) are arranged by Reception.
//
// - Outdoor activities run 8 am to 5 pm, indoor ones (e.g. the pool table) 8 am to 10 pm, unless
//   staff set an activity's own hours in /admin/prices. An activity has to finish by closing time.
// - Times start every 30 minutes.
// - `capacity` is how many can run at the same time (e.g. 4 ATV bikes, 1 tennis court). For an
//   activity priced per kayak / boat / bike each one counts; otherwise a booking uses one.
import type { Experience } from "./types";
import { localDate } from "./i18n/dates";

export const activityHours = {
  outdoor: { open: "08:00", close: "17:00" },
  indoor: { open: "08:00", close: "22:00" },
} as const;

export const SLOT_STEP = 30; // minutes between start times

export type TimedExperience = Experience & { slotMinutes: number };

export const isTimed = (e: Experience): e is TimedExperience => Boolean(e.slotMinutes && e.slotMinutes > 0);

export const capacityOf = (e: Experience) => Math.max(1, e.capacity ?? 1);

export const hoursFor = (e: Experience): { open: string; close: string } =>
  e.opens && e.closes ? { open: e.opens, close: e.closes } : activityHours[e.indoor ? "indoor" : "outdoor"];

export const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

export const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

// Every start time the activity can have in a day
export function startTimes(e: TimedExperience): string[] {
  const { open, close } = hoursFor(e);
  const times: string[] = [];
  for (let t = toMinutes(open); t + e.slotMinutes <= toMinutes(close); t += SLOT_STEP) times.push(toTime(t));
  return times;
}

export const validTime = (time: unknown): time is string => typeof time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
export const validDay = (day: unknown): day is string => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day);

// "17:30" -> "5:30 pm"
export function timeLabel(time: string) {
  const m = toMinutes(time);
  const h = Math.floor(m / 60);
  const suffix = h >= 12 ? "pm" : "am";
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${suffix}`;
}

// "5:00 pm - 5:30 pm"
export const rangeLabel = (time: string, minutes: number) => `${timeLabel(time)} - ${timeLabel(toTime(toMinutes(time) + minutes))}`;

// The days of a stay, arrival and departure day included
export function stayDays(checkIn: string, checkOut: string): string[] {
  const days: string[] = [];
  const d = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  while (d <= end && days.length < 400) {
    days.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return days;
}

// "Mon 15 Dec"
export const dayLabel = (day: string, locale = "en-GB") =>
  localDate(new Date(`${day}T00:00:00Z`), locale, { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });

// The time now in Sri Lanka, "HH:MM"
export const sriLankaTime = () => new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit", hour12: false });

// What the guest picked in the booking form for each timed activity (empty = choose later)
export type ActivityTime = { day: string; time: string };
