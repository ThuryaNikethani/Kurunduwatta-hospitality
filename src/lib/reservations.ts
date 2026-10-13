// Reservations (server only): saves bookings, checks real availability and
// powers the admin dashboard.
//
// Which bookings block dates:
//   - confirmed bookings, and bookings with a paid advance;
//   - new requests ("pending") for HOLD_HOURS, while the team reviews them and
//     the guest pays. After that, an unpaid and unconfirmed request stops
//     blocking the dates (it shows as "Hold expired" in the admin dashboard).
//   - cancelled bookings never block.
import { randomBytes } from "node:crypto";
import { getExperiences, getExtras, getStays } from "./cms";
import { getDb, type Query } from "./db";
import { isNightFree, nightsBetween, usageByNight, type BookedStay } from "./inventory";
import { calculateQuote, countNights } from "./pricing";
import {
  BookingError,
  validateSearch,
  type AvailabilityResult,
  type BookingConfirmation,
  type BookingRequest,
  type SearchInput,
} from "./booking";

export const HOLD_HOURS = 48;

const ACTIVE = `status <> 'cancelled' AND (status = 'confirmed' OR payment_status = 'paid' OR created_at > now() - interval '${HOLD_HOURS} hours')`;

async function activeBookings(query: Query, from: string, to: string): Promise<BookedStay[]> {
  return query<BookedStay>(
    `SELECT stay_slug AS "staySlug", check_in::text AS "checkIn", check_out::text AS "checkOut"
       FROM bookings WHERE ${ACTIVE} AND check_in < $2::date AND check_out > $1::date`,
    [from, to],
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
      pricePerNight: stay.priceFrom,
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

const newReference = () => `KV-${randomBytes(4).toString("hex").slice(0, 6).toUpperCase()}`;

// Validates, prices and saves a booking request. The availability check and the
// insert run in one locked transaction, so two guests can't take the same room.
export async function createBooking(request: BookingRequest): Promise<BookingConfirmation & { stayName: string }> {
  const error = validateSearch(request);
  if (error) throw new BookingError(error);

  const { guest } = request;
  if (!guest.firstName.trim() || !guest.lastName.trim()) throw new BookingError("Please enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guest.email)) throw new BookingError("Please enter a valid email address.");
  if (!guest.phone.trim()) throw new BookingError("Please enter a phone number.");

  const [stays, extras, experiences, db] = await Promise.all([getStays(), getExtras(), getExperiences(), getDb()]);
  const stay = stays.find((s) => s.slug === request.staySlug);
  if (!stay) throw new BookingError("Please choose a room or villa.");
  if (request.adults + request.children > stay.guests) {
    throw new BookingError(`${stay.name} fits up to ${stay.guests} guests.`);
  }

  // Price is always recalculated on the server - never trusted from the browser.
  const chosenExtras = extras.filter((e) => request.extraIds.includes(e.id));
  const chosenExperiences = experiences.filter((e) => request.experienceSlugs.includes(e.slug));
  const quote = calculateQuote({
    stay,
    nights: countNights(request.checkIn, request.checkOut),
    guests: request.adults + request.children,
    extras: chosenExtras,
    experiences: chosenExperiences,
    offer: request.offer,
  });
  const totalCents = Math.round(quote.total * 100);
  const reference = newReference();

  await db.transaction(async (query) => {
    await query("SELECT pg_advisory_xact_lock(4471)"); // one booking check at a time
    const usage = usageByNight(await activeBookings(query, request.checkIn, request.checkOut));
    const free = nightsBetween(request.checkIn, request.checkOut).every((night) => isNightFree(stay.slug, night, usage));
    if (!free) {
      throw new BookingError(`Sorry, the ${stay.name} is already booked for some of your dates. Please choose other dates or another room.`);
    }
    await query(
      `INSERT INTO bookings (reference, stay_slug, check_in, check_out, adults, children, guest_name, guest_email,
         guest_phone, guest_country, arrival_time, requests, extras, experiences, offer, payment_method, total_cents, advance_cents)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
      [
        reference,
        stay.slug,
        request.checkIn,
        request.checkOut,
        request.adults,
        request.children,
        `${guest.firstName.trim()} ${guest.lastName.trim()}`,
        guest.email.trim(),
        guest.phone.trim(),
        guest.country.trim(),
        guest.arrivalTime,
        guest.requests.trim(),
        JSON.stringify(chosenExtras.map((e) => e.name)),
        JSON.stringify(chosenExperiences.map((e) => e.title)),
        request.offer,
        guest.payment === "deposit" ? "card" : "bank-transfer",
        totalCents,
        Math.round(totalCents / 2),
      ],
    );
  });

  return { reference, status: "pending", quote, stayName: stay.name };
}

// ---------- Payments ----------

export async function markAdvancePaid(reference: string, transactionId: string) {
  const db = await getDb();
  await db.query(
    `UPDATE bookings SET payment_status = 'paid', transaction_id = $2, updated_at = now() WHERE reference = $1`,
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
  paymentMethod: "card" | "bank-transfer";
  totalCents: number;
  advanceCents: number;
  status: "pending" | "confirmed" | "cancelled";
  paymentStatus: "unpaid" | "paid";
  transactionId: string | null;
  adminNotes: string;
  createdAt: string;
  holdExpired: boolean;
};

const ROW = `reference, stay_slug AS "staySlug", check_in::text AS "checkIn", check_out::text AS "checkOut", adults, children,
  guest_name AS "guestName", guest_email AS "guestEmail", guest_phone AS "guestPhone", guest_country AS "guestCountry",
  arrival_time AS "arrivalTime", requests, extras, experiences, offer, payment_method AS "paymentMethod",
  total_cents AS "totalCents", advance_cents AS "advanceCents", status, payment_status AS "paymentStatus",
  transaction_id AS "transactionId", admin_notes AS "adminNotes", created_at::text AS "createdAt",
  (status = 'pending' AND payment_status = 'unpaid' AND created_at <= now() - interval '${HOLD_HOURS} hours') AS "holdExpired"`;

export async function listBookings(filter: "upcoming" | "past" | "all" = "upcoming"): Promise<BookingRow[]> {
  const db = await getDb();
  const where =
    filter === "upcoming" ? "WHERE check_out >= CURRENT_DATE" : filter === "past" ? "WHERE check_out < CURRENT_DATE" : "";
  const order = filter === "past" ? "check_in DESC" : "check_in ASC, created_at ASC";
  return db.query<BookingRow>(`SELECT ${ROW} FROM bookings ${where} ORDER BY ${order} LIMIT 500`);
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
      const others = await query<BookedStay>(
        `SELECT stay_slug AS "staySlug", check_in::text AS "checkIn", check_out::text AS "checkOut"
           FROM bookings WHERE ${ACTIVE} AND reference <> $3 AND check_in < $2::date AND check_out > $1::date`,
        [booking.checkIn, booking.checkOut, reference],
      );
      const usage = usageByNight(others);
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
