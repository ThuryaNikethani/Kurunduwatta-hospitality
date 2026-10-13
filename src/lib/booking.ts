// Booking engine integration.
// Availability and reservations currently run on example data so the full
// booking flow works end to end. Replace the marked parts with calls to the
// chosen booking engine / channel manager (BOOKING_API_URL, BOOKING_API_KEY).
import { getExperiences, getExtras, getStays } from "./cms";
import { MAX_NIGHTS, calculateQuote, countNights, type Quote } from "./pricing";
import type { PaymentOffer } from "./payments/types";

export type SearchInput = {
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
};

export type GuestDetails = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  arrivalTime: string;
  requests: string;
  payment: "pay-at-hotel" | "deposit";
};

export type BookingRequest = SearchInput & {
  staySlug: string;
  extraIds: string[];
  experienceSlugs: string[];
  offer: string | null;
  guest: GuestDetails;
};

export type AvailabilityResult = {
  staySlug: string;
  available: boolean;
  pricePerNight: number;
  reason: string | null;
};

export type BookingConfirmation = {
  reference: string;
  status: "pending";
  quote: Quote;
  payment?: PaymentOffer; // set when the guest chose to pay the advance by card
};

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export function todayIso() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

// Returns an error message, or null when the search is valid.
export function validateSearch({ checkIn, checkOut, adults, children }: SearchInput, today = todayIso()) {
  if (!isoDate.test(checkIn) || !isoDate.test(checkOut)) return "Please choose your check-in and check-out dates.";
  if (checkIn < today) return "Check-in can't be in the past.";
  const nights = countNights(checkIn, checkOut);
  if (nights < 1) return "Check-out must be after check-in.";
  if (nights > MAX_NIGHTS) return `For stays longer than ${MAX_NIGHTS} nights, please contact us directly.`;
  if (!Number.isInteger(adults) || adults < 1) return "At least one adult is required.";
  if (!Number.isInteger(children) || children < 0) return "Please check the number of children.";
  return null;
}

export async function checkAvailability(search: SearchInput): Promise<AvailabilityResult[]> {
  const guests = search.adults + search.children;
  const stays = await getStays();

  // Example rule: only guest capacity is checked.
  // Later: ask the booking engine for live inventory and rates for these dates.
  return stays.map((stay) => ({
    staySlug: stay.slug,
    available: guests <= stay.guests,
    pricePerNight: stay.priceFrom,
    reason: guests > stay.guests ? `Fits up to ${stay.guests} guests` : null,
  }));
}

export async function createBooking(request: BookingRequest): Promise<BookingConfirmation> {
  const error = validateSearch(request);
  if (error) throw new BookingError(error);

  const { guest } = request;
  if (!guest.firstName.trim() || !guest.lastName.trim()) throw new BookingError("Please enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guest.email)) throw new BookingError("Please enter a valid email address.");
  if (!guest.phone.trim()) throw new BookingError("Please enter a phone number.");

  const [stays, extras, experiences] = await Promise.all([getStays(), getExtras(), getExperiences()]);
  const stay = stays.find((s) => s.slug === request.staySlug);
  if (!stay) throw new BookingError("Please choose a room or villa.");

  const availability = await checkAvailability(request);
  if (!availability.find((a) => a.staySlug === stay.slug)?.available) {
    throw new BookingError(`${stay.name} is not available for your dates and party size.`);
  }

  // Price is always recalculated on the server - never trusted from the browser.
  const quote = calculateQuote({
    stay,
    nights: countNights(request.checkIn, request.checkOut),
    guests: request.adults + request.children,
    extras: extras.filter((e) => request.extraIds.includes(e.id)),
    experiences: experiences.filter((e) => request.experienceSlugs.includes(e.slug)),
    offer: request.offer,
  });

  // Emails to the villa and guest are sent by /api/bookings. Later: create the
  // reservation in the booking engine and take the deposit through a payment gateway.
  const reference = `KV-${Date.now().toString(36).toUpperCase().slice(-6)}`;

  return { reference, status: "pending", quote };
}

export class BookingError extends Error {}
