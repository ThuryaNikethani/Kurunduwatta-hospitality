// Booking price calculation - shared by the booking page (live summary)
// and the bookings API (final price), so both always agree.
import type { Experience, Extra, MealPlan, Stay } from "./types";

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

// Package rates from the Offers page (proposed rates, subject to Management approval).
//  - "fixed": a set price for 5 or 7 nights by meal plan. Applied as a saving, so a
//    guest never pays more than the normal room rate.
//  - "nightly": a package price per room per night. When the package covers
//    accommodation only, the chosen meal plan is added as a supplement.
type PackageRule =
  | { type: "fixed"; label: string; prices: Record<5 | 7, Record<MealPlan, number>> }
  | { type: "nightly"; label: string; price: number; includesMeals: boolean; maxGuests?: number };

const packages: Record<string, PackageRule> = {
  "long-stay-tea-garden-retreat": {
    type: "fixed",
    label: "Long Stay package",
    prices: {
      5: { RO: 900, BB: 1000, HB: 1125, FB: 1250 },
      7: { RO: 1250, BB: 1450, HB: 1575, FB: 1750 },
    },
  },
  "honeymoon-romantic-escape": { type: "nightly", label: "Honeymoon package", price: 325, includesMeals: false, maxGuests: 2 },
  "tea-garden-holiday": { type: "nightly", label: "Tea Garden Holiday package", price: 275, includesMeals: true },
  "ceylon-tea-experience": { type: "nightly", label: "Ceylon Tea Experience package", price: 300, includesMeals: false },
};

export type QuoteInput = {
  stay: Stay;
  nights: number;
  guests: number;
  mealPlan?: MealPlan;
  extras: Extra[];
  experiences: Experience[];
  experienceUnits?: Record<string, number>; // how many kayaks / boat rides / bikes
  offer?: string | null;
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

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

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

export function calculateQuote({ stay, nights, guests, mealPlan = "BB", extras, experiences, experienceUnits, offer }: QuoteInput): Quote {
  const rates = ratesFor(stay, guests);
  const tier = occupancyTier(stay, guests);
  const nightlyRate = rates?.[mealPlan] ?? stay.priceFrom;
  let roomTotal = nightlyRate * nights;
  let roomLabel = `${formatPrice(nightlyRate)} × ${plural(nights, "night")}${tier ? ` (${tier.label})` : ""}`;
  let discount = 0;
  let discountLabel: string | null = null;
  let offerNote: string | null = null;
  const lines: QuoteLine[] = [];

  const rule = offer ? packages[offer] : undefined;
  if (rule && stay.slug === "full-villa") {
    offerNote = "Package prices are per room, so standard Full Villa rates apply.";
  } else if (rule?.type === "fixed") {
    if (nights < 5) {
      offerNote = "The Long Stay package starts from 5 nights. Standard rates apply.";
    } else {
      const covered = nights >= 7 ? 7 : 5;
      const packagePrice = rule.prices[covered][mealPlan] + nightlyRate * (nights - covered);
      if (packagePrice < roomTotal) {
        discount = roomTotal - packagePrice;
        discountLabel = `${rule.label} (${covered} nights)`;
      } else {
        offerNote = "Standard rates for this room are already lower than the package, so they apply.";
      }
    }
  } else if (rule?.type === "nightly") {
    if (rule.maxGuests && guests > rule.maxGuests) {
      offerNote = `The ${rule.label} is for up to ${rule.maxGuests} guests. Standard rates apply.`;
    } else {
      roomTotal = rule.price * nights;
      roomLabel = `${rule.label}: ${formatPrice(rule.price)} × ${plural(nights, "night")}`;
      const supplement = rule.includesMeals ? 0 : Math.max(0, nightlyRate - (rates?.RO ?? nightlyRate));
      if (supplement > 0) {
        lines.push({ label: `${mealPlanLabels[mealPlan]} supplement × ${plural(nights, "night")}`, amount: supplement * nights });
      }
    }
  }

  for (const extra of extras) {
    const free = extra.freeOnFullBoard && mealPlan === "FB";
    lines.push({
      label: free ? `${extra.name} (free with Full Board)` : extra.name,
      amount: free ? 0 : extra.unit === "person-night" ? extra.price * guests * nights : extra.price,
    });
  }
  for (const experience of experiences) {
    if (experience.perUnit) {
      const units = unitsFor(experience, experienceUnits);
      lines.push({ label: `${experience.title} × ${plural(units, experience.perUnit)}`, amount: experience.priceFrom * units });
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

export function formatPrice(amount: number) {
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 })}`;
}
