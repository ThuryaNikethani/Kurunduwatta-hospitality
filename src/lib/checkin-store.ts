// Guest check-in forms (server only): checks and saves the forms filled at Reception,
// and the part a walk-in guest fills on their own phone through a secret link.
import { randomBytes } from "node:crypto";
import { getDb } from "./db";
import { sriLankaToday } from "./booking";
import { getBooking } from "./reservations";
import {
  checkInFromBooking,
  checkInMealPlans,
  emptyCheckIn,
  guestFields,
  noWelcome,
  welcomeItems,
  type CheckInForm,
  type CheckInMealPlan,
  type WelcomeKey,
} from "./checkin-form";

export type SavedCheckIn = {
  id: number;
  form: CheckInForm;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
  guestToken: string | null; // the guest's link, while it can still be used
  guestSubmittedAt: string | null;
};

export const GUEST_LINK_HOURS = 24;

export class CheckInError extends Error {}

const MAX_SIGNATURE = 300_000; // characters of base64, about 220 KB

const text = (value: unknown, max: number, label: string) => {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new CheckInError(`Please check "${label}".`);
  if (value.length > max) throw new CheckInError(`"${label}" is longer than expected.`);
  return value.trim();
};
const pattern = (value: string, re: RegExp, label: string) => {
  if (value && !re.test(value)) throw new CheckInError(`Please check "${label}".`);
  return value;
};
const signature = (value: unknown, label: string) => {
  if (!value) return "";
  if (typeof value !== "string" || !value.startsWith("data:image/png;base64,") || !/^[A-Za-z0-9+/=]+$/.test(value.slice(22))) {
    throw new CheckInError(`The ${label} couldn't be read. Please sign again.`);
  }
  if (value.length > MAX_SIGNATURE) throw new CheckInError(`The ${label} is too large. Please clear it and sign again.`);
  return value;
};

const date = /^\d{4}-\d{2}-\d{2}$/;
const time = /^\d{2}:\d{2}$/;
const count = /^\d{1,2}$/;

function validate(input: unknown): CheckInForm {
  if (!input || typeof input !== "object") throw new CheckInError("Invalid form.");
  const f = input as Record<string, unknown>;
  const welcomeIn = (f.welcome && typeof f.welcome === "object" ? f.welcome : {}) as Record<string, unknown>;
  const mealPlan = (f.mealPlan ?? "") as CheckInMealPlan;
  if (mealPlan && !checkInMealPlans.includes(mealPlan as never)) throw new CheckInError('Please check "Meal Plan".');

  const form: CheckInForm = {
    arrivalDate: pattern(text(f.arrivalDate, 10, "Date of Arrival"), date, "Date of Arrival"),
    guestName: text(f.guestName, 100, "Guest Name"),
    bookingName: text(f.bookingName, 100, "Booking / Reservation Name"),
    bookingReference: text(f.bookingReference, 40, "Booking Reference No."),
    contactNumber: text(f.contactNumber, 40, "Contact Number"),
    email: text(f.email, 254, "Email Address"),
    adults: pattern(text(f.adults, 2, "Adults"), count, "Adults"),
    children: pattern(text(f.children, 2, "Children"), count, "Children"),
    total: pattern(text(f.total, 2, "Total"), count, "Total"),
    checkInDate: pattern(text(f.checkInDate, 10, "Check-in Date"), date, "Check-in Date"),
    checkInTime: pattern(text(f.checkInTime, 5, "Check-in Time"), time, "Check-in Time"),
    checkOutDate: pattern(text(f.checkOutDate, 10, "Check-out Date"), date, "Check-out Date"),
    checkOutTime: pattern(text(f.checkOutTime, 5, "Check-out Time"), time, "Check-out Time"),
    mealPlan,
    mealPlanOther: mealPlan === "other" ? text(f.mealPlanOther, 100, "Meal Plan - Other") : "",
    specialRequests: text(f.specialRequests, 2000, "Special Requests"),
    dietary: text(f.dietary, 2000, "Dietary Requirements / Allergies"),
    welcome: Object.fromEntries(welcomeItems.map((w) => [w.key, welcomeIn[w.key] === true])) as Record<WelcomeKey, boolean>,
    guestSignature: signature(f.guestSignature, "guest signature"),
    staffSignature: signature(f.staffSignature, "staff signature"),
  };
  if (!form.guestName) throw new CheckInError("Please enter the guest's name.");
  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) throw new CheckInError("Please check the email address.");
  return form;
}

type Row = SavedCheckIn;
const COLUMNS = `id, form, created_by AS "createdBy", updated_by AS "updatedBy", created_at::text AS "createdAt", updated_at::text AS "updatedAt",
  CASE WHEN guest_token_expires > now() THEN guest_token END AS "guestToken", guest_submitted_at::text AS "guestSubmittedAt"`;
// Older saved forms get any field added later
const withDefaults = (row: Row): SavedCheckIn => ({ ...row, form: { ...emptyCheckIn(), ...row.form, welcome: { ...noWelcome(), ...row.form.welcome } } });

// Saves a new form (id null) or updates a saved one. Returns its id.
// loadedAt: when the staff member opened the form. If it changed since (e.g. the guest
// sent their part from their phone), the save is refused so nothing is overwritten.
export async function saveCheckIn(id: number | null, input: unknown, staffName: string, loadedAt?: string): Promise<number> {
  const form = validate(input);
  const db = await getDb();
  const values = [form.bookingReference, form.guestName, form.arrivalDate, JSON.stringify(form), staffName];
  if (id === null) {
    const [row] = await db.query<{ id: number }>(
      `INSERT INTO guest_checkins (booking_reference, guest_name, arrival_date, form, created_by, updated_by)
       VALUES ($1, $2, $3, $4::text::jsonb, $5, $5) RETURNING id`,
      values,
    );
    return row.id;
  }
  const rows = await db.query<{ id: number }>(
    `UPDATE guest_checkins SET booking_reference = $1, guest_name = $2, arrival_date = $3, form = $4::text::jsonb,
       updated_by = $5, updated_at = now() WHERE id = $6 AND ($7::text IS NULL OR updated_at::text = $7) RETURNING id`,
    [...values, id, loadedAt ?? null],
  );
  if (!rows.length) {
    const [exists] = await db.query(`SELECT 1 FROM guest_checkins WHERE id = $1`, [id]);
    if (!exists) throw new CheckInError("This form was not found.");
    throw new CheckInError("This form was changed since you opened it (perhaps the guest sent their part). Reload the page to see it, then save again.");
  }
  return id;
}

const nowInSriLanka = () => new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit", hour12: false });

// A fresh link for a walk-in guest to fill their part on their own phone. Creates the
// form from the booking if there isn't one yet. An earlier link stops working.
export async function createGuestLink(bookingReference: string, staffName: string): Promise<number> {
  const booking = await getBooking(bookingReference);
  if (!booking || booking.kind !== "booking" || booking.source !== "walk-in") throw new CheckInError("Only walk-in guests fill this form.");
  if (booking.status === "cancelled") throw new CheckInError("This booking is cancelled.");
  const token = randomBytes(24).toString("base64url");
  const expires = `now() + interval '${GUEST_LINK_HOURS} hours'`;
  const db = await getDb();
  return db.transaction(async (query) => {
    const [existing] = await query<{ id: number }>(
      `SELECT id FROM guest_checkins WHERE booking_reference = $1 ORDER BY created_at DESC LIMIT 1 FOR UPDATE`,
      [booking.reference],
    );
    if (existing) {
      await query(`UPDATE guest_checkins SET guest_token = $2, guest_token_expires = ${expires}, guest_submitted_at = NULL WHERE id = $1`, [
        existing.id,
        token,
      ]);
      return existing.id;
    }
    const form = checkInFromBooking(booking, sriLankaToday(), nowInSriLanka());
    const [row] = await query<{ id: number }>(
      `INSERT INTO guest_checkins (booking_reference, guest_name, arrival_date, form, created_by, updated_by, guest_token, guest_token_expires)
       VALUES ($1, $2, $3, $4::text::jsonb, $5, $5, $6, ${expires}) RETURNING id`,
      [form.bookingReference, form.guestName, form.arrivalDate, JSON.stringify(form), staffName, token],
    );
    return row.id;
  });
}

const validToken = (token: string) => /^[A-Za-z0-9_-]{32}$/.test(token);

// The form a guest opens from their link, or null when the link is wrong, used or expired.
export async function getGuestCheckIn(token: string): Promise<CheckInForm | null> {
  if (!validToken(token)) return null;
  const db = await getDb();
  const [row] = await db.query<Row>(`SELECT ${COLUMNS} FROM guest_checkins WHERE guest_token = $1 AND guest_token_expires > now()`, [token]);
  return row ? withDefaults(row).form : null;
}

// Saves what the guest filled in. Only the guest's own fields are taken; the link then stops working.
// Returns the booking reference, so the guest can be offered card payment.
export async function submitGuestCheckIn(token: string, input: unknown): Promise<string> {
  const expired = "This link has expired or was already used. Please ask Reception for a new one.";
  if (!validToken(token)) throw new CheckInError(expired);
  if (!input || typeof input !== "object") throw new CheckInError("Invalid form.");
  const given = input as Record<string, unknown>;
  const db = await getDb();
  return db.transaction(async (query) => {
    const [row] = await query<Row>(`SELECT ${COLUMNS} FROM guest_checkins WHERE guest_token = $1 AND guest_token_expires > now() FOR UPDATE`, [token]);
    if (!row) throw new CheckInError(expired);
    const merged: Record<string, unknown> = { ...withDefaults(row).form };
    for (const key of guestFields) merged[key] = given[key];
    if (typeof merged.guestName !== "string" || !merged.guestName.trim()) throw new CheckInError("Please enter your name.");
    if (!merged.guestSignature) throw new CheckInError("Please sign the form at the bottom.");
    const form = validate(merged);
    await query(
      `UPDATE guest_checkins SET guest_name = $2, form = $3::text::jsonb, updated_by = 'Guest', updated_at = now(),
         guest_submitted_at = now(), guest_token = NULL, guest_token_expires = NULL WHERE id = $1`,
      [row.id, form.guestName, JSON.stringify(form)],
    );
    return form.bookingReference;
  });
}

export async function getCheckIn(id: number): Promise<SavedCheckIn | null> {
  if (!Number.isInteger(id) || id < 1) return null;
  const db = await getDb();
  const [row] = await db.query<Row>(`SELECT ${COLUMNS} FROM guest_checkins WHERE id = $1`, [id]);
  return row ? withDefaults(row) : null;
}

export type CheckInSummary = { id: number; bookingReference: string; guestName: string; arrivalDate: string; createdBy: string; createdAt: string };

export async function listCheckIns(limit = 200): Promise<CheckInSummary[]> {
  const db = await getDb();
  return db.query<CheckInSummary>(
    `SELECT id, booking_reference AS "bookingReference", guest_name AS "guestName", arrival_date AS "arrivalDate",
       created_by AS "createdBy", created_at::text AS "createdAt"
       FROM guest_checkins ORDER BY created_at DESC LIMIT $1`,
    [limit],
  );
}

// Booking reference -> its check-in form's id and the guest's dietary notes and requests
// (for the reports: Reception's lists and the kitchen).
export async function checkInNotesForBookings(references: string[]): Promise<Map<string, { id: number; dietary: string; specialRequests: string }>> {
  const refs = references.filter(Boolean);
  if (!refs.length) return new Map();
  const db = await getDb();
  const rows = await db.query<{ reference: string; id: number; dietary: string | null; specialRequests: string | null }>(
    `SELECT DISTINCT ON (booking_reference) booking_reference AS reference, id, form->>'dietary' AS dietary,
       form->>'specialRequests' AS "specialRequests"
       FROM guest_checkins WHERE booking_reference = ANY($1::text[]) ORDER BY booking_reference, created_at DESC`,
    [refs],
  );
  return new Map(rows.map((r) => [r.reference, { id: r.id, dietary: r.dietary ?? "", specialRequests: r.specialRequests ?? "" }]));
}

// Booking reference -> id of its check-in form, for the bookings that have one.
export async function checkInsForBookings(references: string[]): Promise<Map<string, number>> {
  const refs = references.filter(Boolean);
  if (!refs.length) return new Map();
  const db = await getDb();
  const rows = await db.query<{ reference: string; id: number }>(
    `SELECT DISTINCT ON (booking_reference) booking_reference AS reference, id
       FROM guest_checkins WHERE booking_reference = ANY($1::text[]) ORDER BY booking_reference, created_at DESC`,
    [refs],
  );
  return new Map(rows.map((r) => [r.reference, r.id]));
}
