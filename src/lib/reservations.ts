// Reservations (server only): saves bookings, checks real availability and
// powers the admin dashboard.
//
// Which bookings block dates:
//   - confirmed bookings, and bookings with a paid advance;
//   - new requests ("pending") for HOLD_HOURS, while the team reviews them and
//     the guest pays. After that, an unpaid and unconfirmed request stops
//     blocking the dates (it shows as "Hold expired" in the admin dashboard).
//   - dates blocked by staff (kind = 'block'), e.g. maintenance or private use;
//   - cancelled bookings never block.
import { withOptions } from "./experience-options";
import { randomBytes } from "node:crypto";
import { getExperiences, getExtras, getOffers, getStays } from "./cms";
import { getDb, type Query } from "./db";
import { isNightFree, nightsBetween, usageByNight, type BookedStay } from "./inventory";
import { calculateQuote, countNights, ratesFor, unitsFor } from "./pricing";
import { mealPlans, type Experience, type MealPlan, type Stay } from "./types";
import type { SiteLanguage } from "./i18n/site";
import {
  BookingError,
  validateSearch,
  type AvailabilityResult,
  type BookingConfirmation,
  type BookingRequest,
  type SearchInput,
} from "./booking";

import { ACTIVE, HOLD_HOURS } from "./holds";
import { ActivityError, groups, reserveActivities, type NewActivity } from "./activity-times";
import { capacityOf, isTimed, type ActivityTime } from "./activity-hours";

export { HOLD_HOURS };

async function activeBookings(query: Query, from: string, to: string, exceptReference = ""): Promise<BookedStay[]> {
  return query<BookedStay>(
    `SELECT stay_slug AS "staySlug", check_in::text AS "checkIn", check_out::text AS "checkOut"
       FROM bookings WHERE ${ACTIVE} AND reference <> $3 AND check_in < $2::date AND check_out > $1::date`,
    [from, to, exceptReference],
  );
}

// Availability of every stay option for the guest's dates and party size.
export async function checkAvailability(search: SearchInput): Promise<AvailabilityResult[]> {
  const guests = search.adults + search.children;
  const [stays, db] = await Promise.all([getStays(), getDb()]);
  const usage = usageByNight(await activeBookings(db.query, search.checkIn, search.checkOut));
  const nights = nightsBetween(search.checkIn, search.checkOut);

  return stays.map((stay) => {
    const fits = guests <= stay.guests;
    const free = nights.every((night) => isNightFree(stay.slug, night, usage));
    return {
      staySlug: stay.slug,
      available: fits && free,
      pricePerNight: ratesFor(stay, guests).BB,
      reason: !fits ? `Fits up to ${stay.guests} guests` : !free ? "Booked for your dates" : null,
    };
  });
}

// Nights (YYYY-MM-DD) in [from, to) when a stay option is fully booked.
export async function unavailableNights(staySlug: string, from: string, to: string): Promise<string[]> {
  const db = await getDb();
  const usage = usageByNight(await activeBookings(db.query, from, to));
  return nightsBetween(from, to).filter((night) => !isNightFree(staySlug, night, usage));
}

const newReference = (prefix = "KV") => `${prefix}-${randomBytes(4).toString("hex").slice(0, 6).toUpperCase()}`;

type NewRow = {
  reference: string;
  stay: Stay;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guestCountry: string;
  arrivalTime: string;
  requests: string;
  extras: string[];
  experiences: string[];
  offer: string | null;
  paymentMethod: string;
  totalCents: number;
  advanceCents: number;
  mealPlan: MealPlan;
  kind: "booking" | "block";
  source: string;
  status: "pending" | "confirmed";
  paymentStatus: "unpaid" | "paid";
  adminNotes: string;
  language?: SiteLanguage; // the guest's website language (English when staff add the booking)
};

// The availability check and the insert run in one locked transaction,
// so two bookings can never take the same room.
// activities: the booking's timed activities, saved in the same transaction.
async function insertIfFree(row: NewRow, conflictMessage: string, activities: NewActivity[] = [], by = "guest") {
  const db = await getDb();
  await db.transaction(async (query) => {
    await query("SELECT pg_advisory_xact_lock(4471)"); // one booking check at a time
    const usage = usageByNight(await activeBookings(query, row.checkIn, row.checkOut));
    const free = nightsBetween(row.checkIn, row.checkOut).every((night) => isNightFree(row.stay.slug, night, usage));
    if (!free) throw new BookingError(conflictMessage);
    await query(
      `INSERT INTO bookings (reference, stay_slug, check_in, check_out, adults, children, guest_name, guest_email,
         guest_phone, guest_country, arrival_time, requests, extras, experiences, offer, payment_method, total_cents,
         advance_cents, meal_plan, kind, source, status, payment_status, admin_notes, language)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::text::jsonb,$14::text::jsonb,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25)`,
      [
        row.reference,
        row.stay.slug,
        row.checkIn,
        row.checkOut,
        row.adults,
        row.children,
        row.guestName,
        row.guestEmail,
        row.guestPhone,
        row.guestCountry,
        row.arrivalTime,
        row.requests,
        JSON.stringify(row.extras),
        JSON.stringify(row.experiences),
        row.offer,
        row.paymentMethod,
        row.totalCents,
        row.advanceCents,
        row.mealPlan,
        row.kind,
        row.source,
        row.status,
        row.paymentStatus,
        row.adminNotes,
        row.language ?? "en",
      ],
    );
    try {
      await reserveActivities(query, row.reference, activities, by, { checkIn: row.checkIn, checkOut: row.checkOut });
    } catch (error) {
      throw error instanceof ActivityError ? new BookingError(error.message) : error;
    }
  });
}

// The timed activities of a new booking (kayaking, ATV, pool table...), each with the day and
// time chosen, if any. More kayaks / bikes than fit at once are split into groups.
function timedActivities(
  chosen: Experience[],
  units: Record<string, number> | undefined,
  times: Record<string, ActivityTime> | undefined,
  source: NewActivity["source"],
  strictCapacity: boolean,
): NewActivity[] {
  return chosen.filter(isTimed).flatMap((experience) => {
    const count = experience.perUnit ? unitsFor(experience, units ?? {}) : 1;
    const capacity = capacityOf(experience);
    if (count > capacity && strictCapacity) {
      throw new BookingError(`${experience.title}: up to ${capacity} ${experience.perUnit ?? "booking"}${capacity === 1 ? "" : "s"} at a time. Please book the rest later from your QR page.`);
    }
    const t = times && typeof times === "object" ? times[experience.slug] : undefined;
    return groups(count, capacity).map((n, i) => ({
      experience,
      units: n,
      day: i === 0 && t && typeof t.day === "string" ? t.day : null,
      time: i === 0 && t && typeof t.time === "string" ? t.time : null,
      source,
    }));
  });
}

const validMealPlan = (plan: unknown): MealPlan => (mealPlans.includes(plan as MealPlan) ? (plan as MealPlan) : "BB");

// Validates, prices and saves a booking request from the website.
export async function createBooking(request: BookingRequest, language: SiteLanguage = "en"): Promise<BookingConfirmation & { stayName: string }> {
  const error = validateSearch(request);
  if (error) throw new BookingError(error);

  const { guest } = request;
  if (!guest.firstName.trim() || !guest.lastName.trim()) throw new BookingError("Please enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guest.email)) throw new BookingError("Please enter a valid email address.");
  if (!guest.phone.trim()) throw new BookingError("Please enter a phone number.");
  // Generous limits, only to stop oversized input being saved and emailed
  const tooLong =
    guest.firstName.length > 100 || guest.lastName.length > 100 || guest.email.length > 254 ||
    guest.phone.length > 40 || guest.country.length > 100 || guest.arrivalTime.length > 40;
  if (tooLong) throw new BookingError("Please check your details - some are longer than expected.");
  if (guest.requests.length > 3000) throw new BookingError("Please keep special requests under 3,000 characters.");

  const [stays, extras, experiences, offers] = await Promise.all([getStays(), getExtras(), getExperiences(), getOffers()]);
  const stay = stays.find((s) => s.slug === request.staySlug);
  if (!stay) throw new BookingError("Please choose a room or villa.");
  if (request.adults + request.children > stay.guests) {
    throw new BookingError(`${stay.name} fits up to ${stay.guests} guests.`);
  }

  // Price is always recalculated on the server - never trusted from the browser.
  const mealPlan = validMealPlan(request.mealPlan);
  const chosenExtras = extras.filter((e) => request.extraIds.includes(e.id));
  // each as its chosen price option (price and length), if it has options
  const chosenExperiences = withOptions(experiences.filter((e) => request.experienceSlugs.includes(e.slug)), request.experienceOptions);
  const quote = calculateQuote({
    stay,
    nights: countNights(request.checkIn, request.checkOut),
    guests: request.adults + request.children,
    mealPlan,
    extras: chosenExtras,
    experiences: chosenExperiences,
    experienceUnits: request.experienceUnits,
    offer: offers.find((o) => o.slug === request.offer) ?? null,
  });
  const totalCents = Math.round(quote.total * 100);
  const reference = newReference();

  await insertIfFree(
    {
      reference,
      stay,
      checkIn: request.checkIn,
      checkOut: request.checkOut,
      adults: request.adults,
      children: request.children,
      guestName: `${guest.firstName.trim()} ${guest.lastName.trim()}`,
      guestEmail: guest.email.trim(),
      guestPhone: guest.phone.trim(),
      guestCountry: guest.country.trim(),
      arrivalTime: guest.arrivalTime,
      requests: guest.requests.trim(),
      extras: chosenExtras.map((e) => e.name),
      experiences: quote.lines.filter((l) => chosenExperiences.some((e) => l.label.startsWith(e.title))).map((l) => l.label),
      offer: request.offer,
      paymentMethod: guest.payment === "deposit" ? "card" : "bank-transfer",
      totalCents,
      advanceCents: Math.round(totalCents / 2),
      mealPlan,
      kind: "booking",
      source: "website",
      status: "pending",
      paymentStatus: "unpaid",
      adminNotes: "",
      language,
    },
    `Sorry, the ${stay.name} is already booked for some of your dates. Please choose other dates or another room.`,
    timedActivities(chosenExperiences, request.experienceUnits, request.experienceTimes, "booking", true),
  );

  return { reference, status: "pending", quote, stayName: stay.name };
}

// ---------- Bookings added by staff ----------

export const bookingSources = ["phone", "whatsapp", "walk-in", "email", "travel-agent", "other"] as const;
export const paymentMethods = ["bank-transfer", "cash", "card"] as const;

export type ManualBookingInput = {
  staySlug: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  mealPlan: MealPlan;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  guestCountry: string;
  source: (typeof bookingSources)[number];
  paymentMethod: (typeof paymentMethods)[number];
  total: number | null; // USD; empty = use the website price
  confirmed: boolean;
  advancePaid: boolean;
  paidInFull?: boolean; // walk-in guests often pay the whole stay at Reception
  notes: string;
  // Activities and extras, chosen the same way as on the website (walk-in guests)
  extraIds?: string[];
  experienceSlugs?: string[];
  experienceUnits?: Record<string, number>;
  experienceOptions?: Record<string, number>; // the price option chosen per activity
  experienceTimes?: Record<string, ActivityTime>; // day and time for timed activities (none = choose later)
};

export type BlockInput = { staySlug: string; checkIn: string; checkOut: string; reason: string };

const ADMIN_MAX_NIGHTS = 366;

// Admin dates may be in the past (recording an earlier stay) and longer than the website allows.
function validateAdminDates(checkIn: string, checkOut: string) {
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (!iso.test(checkIn) || !iso.test(checkOut)) return "Please choose the dates.";
  const nights = countNights(checkIn, checkOut);
  if (nights < 1) return "The end date must be after the start date.";
  if (nights > ADMIN_MAX_NIGHTS) return "Please choose at most one year at a time.";
  return null;
}

// A booking taken by phone, WhatsApp, email or at Reception.
export async function createManualBooking(input: ManualBookingInput) {
  const dateError = validateAdminDates(input.checkIn, input.checkOut);
  if (dateError) throw new BookingError(dateError);
  const stay = (await getStays()).find((s) => s.slug === input.staySlug);
  if (!stay) throw new BookingError("Please choose a room or villa.");
  if (!Number.isInteger(input.adults) || input.adults < 1) throw new BookingError("At least one adult is required.");
  const children = Number.isInteger(input.children) && input.children > 0 ? input.children : 0;
  if (input.adults + children > stay.guests) throw new BookingError(`${stay.name} fits up to ${stay.guests} guests.`);
  if (!input.guestName.trim()) throw new BookingError("Please enter the guest's name.");
  if (!input.guestPhone.trim() && !input.guestEmail.trim()) throw new BookingError("Please enter a phone number or email.");
  const tooLong =
    input.guestName.length > 100 || input.guestPhone.length > 40 || input.guestEmail.length > 254 || input.guestCountry.length > 100;
  if (tooLong) throw new BookingError("Please check the guest details - some are longer than expected.");
  if (input.notes.length > 2000) throw new BookingError("Please keep the notes under 2,000 characters.");
  if (input.guestEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.guestEmail.trim())) {
    throw new BookingError("Please check the email address.");
  }
  if (input.total !== null && (!Number.isFinite(input.total) || input.total < 0)) throw new BookingError("Please check the total.");
  if (!bookingSources.includes(input.source)) throw new BookingError("Please choose where the booking came from.");
  if (!paymentMethods.includes(input.paymentMethod)) throw new BookingError("Please choose a payment method.");

  const mealPlan = validMealPlan(input.mealPlan);
  const strings = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : []);
  const extraIds = strings(input.extraIds);
  const experienceSlugs = strings(input.experienceSlugs);
  const units = input.experienceUnits && typeof input.experienceUnits === "object" ? input.experienceUnits : {};
  const [allExtras, allExperiences] = extraIds.length || experienceSlugs.length ? await Promise.all([getExtras(), getExperiences()]) : [[], []];
  const chosenExtras = allExtras.filter((e) => extraIds.includes(e.id));
  const chosenExperiences = withOptions(allExperiences.filter((e) => experienceSlugs.includes(e.slug)), input.experienceOptions);
  const quote = calculateQuote({
    stay,
    nights: countNights(input.checkIn, input.checkOut),
    guests: input.adults + children,
    mealPlan,
    extras: chosenExtras,
    experiences: chosenExperiences,
    experienceUnits: units,
  });
  const total = input.total ?? quote.total;
  const totalCents = Math.round(total * 100);
  const reference = newReference();

  await insertIfFree(
    {
      reference,
      stay,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      adults: input.adults,
      children,
      guestName: input.guestName.trim(),
      guestEmail: input.guestEmail.trim(),
      guestPhone: input.guestPhone.trim(),
      guestCountry: input.guestCountry.trim(),
      arrivalTime: "",
      requests: "",
      extras: chosenExtras.map((e) => e.name),
      experiences: quote.lines.filter((l) => chosenExperiences.some((e) => l.label.startsWith(e.title))).map((l) => l.label),
      offer: null,
      paymentMethod: input.paymentMethod,
      totalCents,
      advanceCents: input.paidInFull ? totalCents : Math.round(totalCents / 2),
      mealPlan,
      kind: "booking",
      source: input.source,
      status: input.confirmed ? "confirmed" : "pending",
      paymentStatus: input.advancePaid || input.paidInFull ? "paid" : "unpaid",
      adminNotes: input.notes.trim(),
    },
    `The ${stay.name} is already booked for some of these nights. Check the occupancy calendar.`,
    timedActivities(chosenExperiences, units, input.experienceTimes, "booking", false),
    "staff",
  );
  return { reference };
}

// Closes a room (or the whole villa) for some nights, e.g. maintenance or private use.
export async function createBlock(input: BlockInput) {
  const dateError = validateAdminDates(input.checkIn, input.checkOut);
  if (dateError) throw new BookingError(dateError);
  const stay = (await getStays()).find((s) => s.slug === input.staySlug);
  if (!stay) throw new BookingError("Please choose what to block.");
  if (input.reason.length > 200) throw new BookingError("Please keep the reason under 200 characters.");
  const reason = input.reason.trim() || "Blocked";

  const reference = newReference("BLK");
  await insertIfFree(
    {
      reference,
      stay,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      adults: 0,
      children: 0,
      guestName: reason,
      guestEmail: "",
      guestPhone: "",
      guestCountry: "",
      arrivalTime: "",
      requests: "",
      extras: [],
      experiences: [],
      offer: null,
      paymentMethod: "none",
      totalCents: 0,
      advanceCents: 0,
      mealPlan: "RO",
      kind: "block",
      source: "staff",
      status: "confirmed",
      paymentStatus: "unpaid",
      adminNotes: "",
    },
    `The ${stay.name} has bookings on some of these nights. Move or cancel them first, or block other dates.`,
  );
  return { reference };
}

// ---------- Payments ----------

export async function markAdvancePaid(reference: string, transactionId: string) {
  const db = await getDb();
  await db.query(
    `UPDATE bookings SET payment_status = 'paid', payment_method = 'card', transaction_id = $2, updated_at = now() WHERE reference = $1`,
    [reference, transactionId],
  );
}

// A walk-in guest paid everything still due by card.
export async function markPaidInFull(reference: string, transactionId: string) {
  const db = await getDb();
  await db.query(
    `UPDATE bookings SET payment_status = 'paid', advance_cents = total_cents, payment_method = 'card', transaction_id = $2,
       updated_at = now() WHERE reference = $1`,
    [reference, transactionId],
  );
}

// ---------- Admin ----------

export type BookingRow = {
  reference: string;
  staySlug: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guestCountry: string;
  arrivalTime: string;
  requests: string;
  extras: string[];
  experiences: string[];
  offer: string | null;
  paymentMethod: string;
  totalCents: number;
  advanceCents: number;
  mealPlan: MealPlan;
  kind: "booking" | "block";
  source: string;
  status: "pending" | "confirmed" | "cancelled";
  paymentStatus: "unpaid" | "paid";
  transactionId: string | null;
  adminNotes: string;
  createdAt: string;
  holdExpired: boolean;
  language: SiteLanguage;
};

const ROW = `reference, stay_slug AS "staySlug", check_in::text AS "checkIn", check_out::text AS "checkOut", adults, children,
  guest_name AS "guestName", guest_email AS "guestEmail", guest_phone AS "guestPhone", guest_country AS "guestCountry",
  arrival_time AS "arrivalTime", requests, extras, experiences, offer, payment_method AS "paymentMethod",
  total_cents AS "totalCents", advance_cents AS "advanceCents", meal_plan AS "mealPlan", kind, source, status,
  payment_status AS "paymentStatus", transaction_id AS "transactionId", admin_notes AS "adminNotes", created_at::text AS "createdAt", language,
  (status = 'pending' AND payment_status = 'unpaid' AND created_at <= now() - interval '${HOLD_HOURS} hours') AS "holdExpired"`;

export async function listBookings(filter: "upcoming" | "past" | "all" = "upcoming"): Promise<BookingRow[]> {
  const db = await getDb();
  const where =
    filter === "upcoming" ? "WHERE check_out >= CURRENT_DATE" : filter === "past" ? "WHERE check_out < CURRENT_DATE" : "";
  const order = filter === "past" ? "check_in DESC" : "check_in ASC, created_at ASC";
  return db.query<BookingRow>(`SELECT ${ROW} FROM bookings ${where} ORDER BY ${order} LIMIT 500`);
}

export async function getBooking(reference: string): Promise<BookingRow | null> {
  const db = await getDb();
  const [row] = await db.query<BookingRow>(`SELECT ${ROW} FROM bookings WHERE reference = $1`, [reference]);
  return row ?? null;
}

export async function bookingsBetween(from: string, to: string): Promise<BookingRow[]> {
  const db = await getDb();
  return db.query<BookingRow>(
    `SELECT ${ROW} FROM bookings WHERE status <> 'cancelled' AND check_in < $2::date AND check_out > $1::date ORDER BY check_in`,
    [from, to],
  );
}

export type AdminAction = "confirm" | "cancel" | "mark-paid" | "reopen";

// Admin action on a booking. Confirming, marking paid or reopening a booking that
// no longer holds its dates (cancelled or hold expired) re-checks availability first.
export async function updateBooking(reference: string, action: AdminAction, notes?: string) {
  const db = await getDb();
  return db.transaction(async (query) => {
    await query("SELECT pg_advisory_xact_lock(4471)");
    const [booking] = await query<BookedStay & { active: boolean }>(
      `SELECT stay_slug AS "staySlug", check_in::text AS "checkIn", check_out::text AS "checkOut", (${ACTIVE}) AS active
         FROM bookings WHERE reference = $1`,
      [reference],
    );
    if (!booking) throw new BookingError("Booking not found.");

    if (action !== "cancel" && !booking.active) {
      const usage = usageByNight(await activeBookings(query, booking.checkIn, booking.checkOut, reference));
      const free = nightsBetween(booking.checkIn, booking.checkOut).every((night) => isNightFree(booking.staySlug, night, usage));
      if (!free) throw new BookingError("These dates are now taken by another booking. Cancel or move the other booking first.");
    }

    const set = {
      confirm: "status = 'confirmed'",
      cancel: "status = 'cancelled'",
      "mark-paid": "payment_status = 'paid'",
      reopen: "status = 'pending', created_at = now()", // restarts the hold
    }[action];
    await query(
      `UPDATE bookings SET ${set}, admin_notes = COALESCE($2, admin_notes), updated_at = now() WHERE reference = $1`,
      [reference, notes ?? null],
    );
  });
}
