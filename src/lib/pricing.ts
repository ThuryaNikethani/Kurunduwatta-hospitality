// Booking price calculation - shared by the booking page (live summary)
// and the bookings API (final price), so both always agree.
import type { Experience, Extra, MealPlan, Offer, Stay } from "./types";
import { makeT, type T } from "./i18n/translate";

const english = makeT(null);

export const SERVICE_CHARGE_RATE = 0.1; // example rate - confirm taxes & service charge
export const MAX_NIGHTS = 30;
export const MAX_UNITS = 10; // kayaks / boat rides / bikes per activity

export const mealPlanLabels: Record<MealPlan, string> = {
  RO: "Room Only",
  BB: "Bed & Breakfast",
  HB: "Half Board",
  FB: "Full Board",
};

export const mealPlanDetails: Record<MealPlan, string> = {
  RO: "Accommodation only",
  BB: "Breakfast included",
  HB: "Breakfast and dinner",
  FB: "Breakfast, lunch and dinner. Gym, billiards and tennis are free",
};

export type QuoteInput = {
  stay: Stay;
  nights: number;
  guests: number;
  mealPlan?: MealPlan;
  extras: Extra[];
  experiences: Experience[];
  experienceUnits?: Record<string, number>; // how many kayaks / boat rides / bikes
  offer?: Offer | null; // its package rule sets the room price
  t?: T; // the wording of the lines, in the website visitor's language (English by default)
};

export type QuoteLine = { label: string; amount: number };

export type Quote = {
  nights: number;
  mealPlan: MealPlan;
  nightlyRate: number;
  roomLabel: string; // e.g. "$275 × 3 nights"
  roomTotal: number;
  discount: number;
  discountLabel: string | null;
  offerNote: string | null; // why a package price was not applied
  lines: QuoteLine[];
  subtotal: number;
  serviceCharge: number;
  total: number;
};

// Nights between two YYYY-MM-DD dates (0 when invalid).
export function countNights(checkIn: string, checkOut: string) {
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.max(0, Math.round((end - start) / 86_400_000));
}

// "3 nights", "1 kayak" in the visitor's language
const count = (t: T, n: number, word: string) => t(`{n} ${n === 1 ? word : `${word}s`}`, { n });

// The rate tier that fits the party (the smallest tier with room for everyone).
export function occupancyTier(stay: Stay, guests: number) {
  const tiers = stay.occupancyRates;
  if (!tiers?.length) return null;
  return [...tiers].sort((a, b) => a.guests - b.guests).find((t) => guests <= t.guests) ?? tiers[tiers.length - 1];
}

// Nightly rates by meal plan for this party size.
export const ratesFor = (stay: Stay, guests: number): Record<MealPlan, number> => occupancyTier(stay, guests)?.rates ?? stay.rates;

export const unitsFor = (experience: Experience, units: Record<string, number> = {}) =>
  Math.min(MAX_UNITS, Math.max(1, Math.floor(units[experience.slug] ?? 1) || 1));

export function calculateQuote({ stay, nights, guests, mealPlan = "BB", extras, experiences, experienceUnits, offer, t = english }: QuoteInput): Quote {
  const rates = ratesFor(stay, guests);
  const tier = occupancyTier(stay, guests);
  const nightlyRate = rates?.[mealPlan] ?? stay.priceFrom;
  let roomTotal = nightlyRate * nights;
  let roomLabel = `${formatPrice(nightlyRate)} × ${count(t, nights, "night")}${tier ? ` (${t(tier.label)})` : ""}`;
  let discount = 0;
  let discountLabel: string | null = null;
  let offerNote: string | null = null;
  const lines: QuoteLine[] = [];

  const rule = offer?.package;
  if (rule && stay.slug === "full-villa") {
    offerNote = t("Package prices are per room, so standard Full Villa rates apply.");
  } else if (rule?.type === "fixed") {
    if (nights < 5) {
      offerNote = t("The {offer} starts from 5 nights. Standard rates apply.", { offer: t(rule.label) });
    } else {
      const covered = nights >= 7 ? 7 : 5;
      const packagePrice = rule.prices[covered][mealPlan] + nightlyRate * (nights - covered);
      if (packagePrice < roomTotal) {
        discount = roomTotal - packagePrice;
        discountLabel = `${t(rule.label)} (${count(t, covered, "night")})`;
      } else {
        offerNote = t("Standard rates for this room are already lower than the package, so they apply.");
      }
    }
  } else if (rule?.type === "nightly") {
    if (rule.maxGuests && guests > rule.maxGuests) {
      offerNote = t("The {offer} is for up to {guests} guests. Standard rates apply.", { offer: t(rule.label), guests: rule.maxGuests });
    } else {
      roomTotal = rule.price * nights;
      roomLabel = `${t(rule.label)}: ${formatPrice(rule.price)} × ${count(t, nights, "night")}`;
      const supplement = rule.includesMeals ? 0 : Math.max(0, nightlyRate - (rates?.RO ?? nightlyRate));
      if (supplement > 0) {
        lines.push({ label: `${t("{plan} supplement", { plan: t(mealPlanLabels[mealPlan]) })} × ${count(t, nights, "night")}`, amount: supplement * nights });
      }
    }
  }

  for (const extra of extras) {
    const free = extra.freeOnFullBoard && mealPlan === "FB";
    // ordered and paid during the stay, so nothing is added now
    const later = extra.unit === "person-meal";
    lines.push({
      label: free
        ? `${extra.name} (${t("free with Full Board")})`
        : later
          ? `${extra.name} (${t("{price} per person / meal, paid during your stay", { price: formatPrice(extra.price) })})`
          : extra.name,
      amount: free || later ? 0 : extra.unit === "person-night" ? extra.price * guests * nights : extra.price,
    });
  }
  for (const experience of experiences) {
    if (experience.freeOnFullBoard && mealPlan === "FB") {
      lines.push({ label: `${experience.title} (${t("free with Full Board")})`, amount: 0 });
    } else if (experience.perUnit) {
      const units = unitsFor(experience, experienceUnits);
      lines.push({ label: `${experience.title} × ${count(t, units, experience.perUnit)}`, amount: experience.priceFrom * units });
    } else {
      lines.push({ label: `${experience.title} × ${guests}`, amount: experience.priceFrom * guests });
    }
  }

  const subtotal = roomTotal - discount + lines.reduce((sum, line) => sum + line.amount, 0);
  const serviceCharge = Math.round(subtotal * SERVICE_CHARGE_RATE * 100) / 100;

  return {
    nights,
    mealPlan,
    nightlyRate,
    roomLabel,
    roomTotal,
    discount,
    discountLabel,
    offerNote,
    lines,
    subtotal,
    serviceCharge,
    total: Math.round((subtotal + serviceCharge) * 100) / 100,
  };
}

// What an extra costs, as shown in the booking forms
export function extraPriceLabel(extra: Extra, mealPlan: MealPlan, t: T = english) {
  if (extra.freeOnFullBoard && mealPlan === "FB") return t("Free with Full Board");
  if (extra.unit === "person-meal") return t("{price} per person / meal, added to your room bill when you order", { price: formatPrice(extra.price) });
  return `${formatPrice(extra.price)} ${t(extra.unit === "person-night" ? "per person / night" : "per stay")}`;
}

// What an activity costs, as shown in the booking forms
export function experiencePriceLabel(experience: Experience, mealPlan: MealPlan, t: T = english) {
  if (experience.freeOnFullBoard && mealPlan === "FB") return t("Free with Full Board");
  return t(`From {price} per ${experience.perUnit ?? "person"}`, { price: formatPrice(experience.priceFrom) });
}

export function formatPrice(amount: number) {
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 })}`;
}
