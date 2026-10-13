// Booking types and validation (safe to import in the browser).
// Saving bookings and checking availability live in ./reservations (server only).
import { MAX_NIGHTS, countNights, type Quote } from "./pricing";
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

export class BookingError extends Error {}
