// Booking types and validation (safe to import in the browser).
// Saving bookings and checking availability live in ./reservations (server only).
import { MAX_NIGHTS, countNights, type Quote } from "./pricing";
import type { PaymentOffer } from "./payments/types";
import type { MealPlan } from "./types";
import type { ActivityTime } from "./activity-hours";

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
  mealPlan: MealPlan;
  extraIds: string[];
  experienceSlugs: string[];
  experienceUnits?: Record<string, number>; // kayaks / boat rides / bikes per activity
  experienceOptions?: Record<string, number>; // the price option chosen per activity (its position)
  experienceTimes?: Record<string, ActivityTime>; // day and time for timed activities (none = choose later)
  offer: string | null;
  guest: GuestDetails;
  turnstileToken?: string; // spam check (when Cloudflare Turnstile is set up)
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

// Today's date in Sri Lanka as YYYY-MM-DD.
export const sriLankaToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });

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
