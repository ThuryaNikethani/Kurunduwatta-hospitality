// Guest check-in forms (server only): checks and saves the forms filled at Reception.
import { getDb } from "./db";
import { checkInMealPlans, emptyCheckIn, noWelcome, welcomeItems, type CheckInForm, type CheckInMealPlan, type WelcomeKey } from "./checkin-form";

export type SavedCheckIn = {
  id: number;
  form: CheckInForm;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
};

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

type Row = { id: number; form: CheckInForm; createdBy: string; updatedBy: string; createdAt: string; updatedAt: string };
const COLUMNS = `id, form, created_by AS "createdBy", updated_by AS "updatedBy", created_at::text AS "createdAt", updated_at::text AS "updatedAt"`;
// Older saved forms get any field added later
const withDefaults = (row: Row): SavedCheckIn => ({ ...row, form: { ...emptyCheckIn(), ...row.form, welcome: { ...noWelcome(), ...row.form.welcome } } });

// Saves a new form (id null) or updates a saved one. Returns its id.
export async function saveCheckIn(id: number | null, input: unknown, staffName: string): Promise<number> {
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
       updated_by = $5, updated_at = now() WHERE id = $6 RETURNING id`,
    [...values, id],
  );
  if (!rows.length) throw new CheckInError("This form was not found.");
  return id;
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
