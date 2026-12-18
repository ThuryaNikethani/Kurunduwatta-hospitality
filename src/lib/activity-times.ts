// Activity times (server only): which activities a guest has booked, the day and time of each,
// and how many are free at a time. See src/lib/activity-hours.ts for the opening hours.
import { lengthsOf } from "./experience-options";
import { getDb, type Query } from "./db";
import { ACTIVE } from "./holds";
import { getExperiences } from "./cms";
import { sriLankaToday } from "./booking";
import { capacityOf, isTimed, sriLankaTime, startTimes, stayDays, toMinutes, validDay, validTime, type TimedExperience } from "./activity-hours";

export class ActivityError extends Error {}

export type ActivityBooking = {
  id: number;
  bookingReference: string;
  slug: string;
  title: string;
  units: number;
  minutes: number;
  day: string | null;
  time: string | null;
  source: "booking" | "guest" | "staff";
  orderId: number | null;
  updatedBy: string;
};

const COLUMNS = (p = "") => `${p}id AS id, ${p}booking_reference AS "bookingReference", ${p}experience_slug AS slug, ${p}title AS title,
  ${p}units AS units, ${p}minutes AS minutes, ${p}day::text AS day, ${p}start_time AS time, ${p}source AS source,
  ${p}order_id AS "orderId", ${p}updated_by AS "updatedBy"`;

// Rows that still hold their time: not cancelled, their booking still holds its room, and the
// order they came from (if any) not cancelled. `a` is activity_bookings.
const LIVE = `a.state = 'booked'
  AND a.booking_reference IN (SELECT reference FROM bookings WHERE ${ACTIVE})
  AND (a.order_id IS NULL OR a.order_id IN (SELECT id FROM folio_orders WHERE status <> 'cancelled'))`;

const LOCK = "SELECT pg_advisory_xact_lock(4472)"; // one activity time check at a time

export async function timedExperiences(): Promise<TimedExperience[]> {
  return (await getExperiences()).filter(isTimed);
}

// Start times on a day with room for `units` more. exceptId: a row being moved (it doesn't
// block itself). Times already gone today are left out.
async function freeTimes(query: Query, e: TimedExperience, day: string, units: number, exceptId = 0): Promise<string[]> {
  const capacity = capacityOf(e);
  if (units > capacity) return [];
  const taken = await query<{ time: string; minutes: number; units: number }>(
    `SELECT a.start_time AS time, a.minutes, a.units FROM activity_bookings a
      WHERE a.experience_slug = $1 AND a.day = $2::date AND a.start_time IS NOT NULL AND a.id <> $3 AND ${LIVE}`,
    [e.slug, day, exceptId],
  );
  const today = sriLankaToday();
  if (day < today) return [];
  const now = day === today ? toMinutes(sriLankaTime()) : -1;
  return startTimes(e).filter((time) => {
    const start = toMinutes(time);
    if (start <= now) return false;
    const end = start + e.slotMinutes;
    const used = taken.reduce((n, t) => {
      const s = toMinutes(t.time);
      return s < end && s + t.minutes > start ? n + t.units : n;
    }, 0);
    return used + units <= capacity;
  });
}

export type DayTimes = { times: string[]; booked: string[] };

// The time picker's list for a day: the start times still free, and the ones already booked
// (shown as "Booked"). Times already gone today are in neither. minutes: the length being booked
// (a price option's, or an activity already booked); one the activity doesn't have is ignored
// unless trusted (an existing booking's own length).
export async function availableTimes(slug: string, day: string, units: number, exceptId = 0, minutes?: unknown, trusted = false): Promise<DayTimes> {
  const none = { times: [], booked: [] };
  if (!validDay(day)) return none;
  const found = (await timedExperiences()).find((x) => x.slug === slug);
  const today = sriLankaToday();
  if (!found || day < today) return none;
  const length = Number(minutes);
  const allowed = Number.isInteger(length) && length > 0 && length <= 600 && (trusted || lengthsOf(found).includes(length));
  const e = allowed ? { ...found, slotMinutes: length } : found;
  const db = await getDb();
  const times = await freeTimes(db.query, e, day, Math.max(1, Math.floor(units) || 1), exceptId);
  const now = day === today ? toMinutes(sriLankaTime()) : -1;
  const booked = startTimes(e).filter((t) => toMinutes(t) > now && !times.includes(t));
  return { times, booked };
}

export type NewActivity = {
  experience: TimedExperience;
  units: number;
  day?: string | null;
  time?: string | null;
  source: ActivityBooking["source"];
  orderId?: number | null;
};

// Saves a booking's activities. Run inside the transaction that saves the booking or order, so
// both are saved or neither. A chosen time must still be free.
export async function reserveActivities(query: Query, reference: string, items: NewActivity[], by: string, stay?: { checkIn: string; checkOut: string }) {
  if (items.length === 0) return;
  await query(LOCK);
  for (const item of items) {
    const { experience: e, units } = item;
    const day = item.day || null;
    const time = day ? item.time || null : null;
    if (day || time) {
      if (!validDay(day) || !validTime(time)) throw new ActivityError(`Please choose a day and time for ${e.title}.`);
      if (stay && !stayDays(stay.checkIn, stay.checkOut).includes(day)) throw new ActivityError(`Please choose a day during your stay for ${e.title}.`);
      if (!(await freeTimes(query, e, day, units)).includes(time)) {
        throw new ActivityError(`Sorry, ${e.title} is no longer free at that time. Please choose another time.`);
      }
    }
    await query(
      `INSERT INTO activity_bookings (booking_reference, experience_slug, title, units, minutes, day, start_time, source, order_id, updated_by)
       VALUES ($1, $2, $3, $4, $5, $6::date, $7, $8, $9, $10)`,
      [reference, e.slug, e.title, units, e.slotMinutes, day, time, item.source, item.orderId ?? null, by],
    );
  }
}

// A number of kayaks / bikes split into groups that fit at one time, e.g. 5 bikes -> 4 + 1
export function groups(units: number, capacity: number) {
  const out: number[] = [];
  for (let left = units; left > 0; left -= capacity) out.push(Math.min(left, capacity));
  return out;
}

// A guest's activities that still count (the QR page and the guest's bill)
export async function activitiesFor(reference: string): Promise<ActivityBooking[]> {
  const db = await getDb();
  return db.query<ActivityBooking>(
    `SELECT ${COLUMNS("a.")} FROM activity_bookings a WHERE a.booking_reference = $1 AND ${LIVE}
      ORDER BY a.day NULLS FIRST, a.start_time, a.id`,
    [reference],
  );
}

// Sets or changes an activity's day and time. guestOf: the booking reference when the guest
// does it from their QR code (only their own activities, and not ones already started).
export async function setActivityTime(
  id: number,
  input: { day?: unknown; time?: unknown },
  by: string,
  stay: { checkIn: string; checkOut: string; reference?: string },
): Promise<ActivityBooking> {
  if (!Number.isInteger(id)) throw new ActivityError("Activity not found.");
  const { day, time } = input;
  if (!validDay(day) || !validTime(time)) throw new ActivityError("Please choose a day and time.");
  // Read before the transaction: on local PGlite (one connection) a query outside it would wait for it
  const timed = await timedExperiences();
  const db = await getDb();
  return db.transaction(async (query) => {
    await query(LOCK);
    const [row] = await query<ActivityBooking>(`SELECT ${COLUMNS("a.")} FROM activity_bookings a WHERE a.id = $1 AND ${LIVE}`, [id]);
    if (!row || (stay.reference && row.bookingReference !== stay.reference)) throw new ActivityError("Activity not found.");
    const today = sriLankaToday();
    const started = row.day && row.time && (row.day < today || (row.day === today && toMinutes(row.time) <= toMinutes(sriLankaTime())));
    if (stay.reference && started) throw new ActivityError("This activity has already started. Please ask Reception to change it.");
    if (!stayDays(stay.checkIn, stay.checkOut).includes(day)) throw new ActivityError("Please choose a day during the stay.");
    const e = timed.find((x) => x.slug === row.slug);
    if (!e) throw new ActivityError("This activity can no longer be booked for a time. Please ask Reception.");
    // Staff may change the length if the activity's length changed since it was booked
    const current = { ...e, slotMinutes: row.minutes };
    if (!(await freeTimes(query, current, day, row.units, row.id)).includes(time)) {
      throw new ActivityError(`Sorry, ${row.title} is not free at that time. Please choose another time.`);
    }
    const [updated] = await query<ActivityBooking>(
      `UPDATE activity_bookings a SET day = $2::date, start_time = $3, updated_by = $4, updated_at = now() WHERE a.id = $1 RETURNING ${COLUMNS("a.")}`,
      [id, day, time, by],
    );
    return updated;
  });
}

// Staff: takes the time off an activity (the guest can choose again)
export async function clearActivityTime(id: number, by: string) {
  const db = await getDb();
  const [row] = await db.query<ActivityBooking>(
    `UPDATE activity_bookings a SET day = NULL, start_time = NULL, updated_by = $2, updated_at = now() WHERE a.id = $1 AND ${LIVE} RETURNING ${COLUMNS("a.")}`,
    [id, by],
  );
  if (!row) throw new ActivityError("Activity not found.");
  return row;
}

export type ScheduleRow = ActivityBooking & { guestName: string; staySlug: string; checkIn: string; checkOut: string };

// Staff: the activities booked on a day, and the ones still waiting for a time (guests staying
// that day or arriving later)
export async function activitySchedule(day: string): Promise<{ booked: ScheduleRow[]; waiting: ScheduleRow[] }> {
  if (!validDay(day)) throw new ActivityError("Please choose a day.");
  const db = await getDb();
  const cols = `${COLUMNS("a.")}, b.guest_name AS "guestName", b.stay_slug AS "staySlug", b.check_in::text AS "checkIn", b.check_out::text AS "checkOut"`;
  const [booked, waiting] = await Promise.all([
    db.query<ScheduleRow>(
      `SELECT ${cols} FROM activity_bookings a JOIN bookings b ON b.reference = a.booking_reference
        WHERE a.day = $1::date AND ${LIVE} ORDER BY a.start_time, a.title, a.id`,
      [day],
    ),
    db.query<ScheduleRow>(
      `SELECT ${cols} FROM activity_bookings a JOIN bookings b ON b.reference = a.booking_reference
        WHERE a.day IS NULL AND b.check_out >= $1::date AND ${LIVE} ORDER BY b.check_in, a.id LIMIT 200`,
      [day],
    ),
  ]);
  return { booked, waiting };
}

// Which booking an activity belongs to, with its stay dates
export async function activityStay(id: number) {
  if (!Number.isInteger(id)) return null;
  const db = await getDb();
  const [row] = await db.query<{ reference: string; checkIn: string; checkOut: string; units: number; minutes: number; slug: string }>(
    `SELECT a.booking_reference AS reference, b.check_in::text AS "checkIn", b.check_out::text AS "checkOut", a.units, a.minutes, a.experience_slug AS slug
       FROM activity_bookings a JOIN bookings b ON b.reference = a.booking_reference WHERE a.id = $1`,
    [id],
  );
  return row ?? null;
}
