// Booking price calculation - shared by the booking page (live summary)
// and the bookings API (final price), so both always agree.
import type { Experience, Extra, Stay } from "./types";

export const SERVICE_CHARGE_RATE = 0.1; // example rate - confirm taxes & service charge
export const MAX_NIGHTS = 30;

// Example offer rules, keyed by offer slug
const offerRules: Record<string, { minNights: number; roomDiscount: number; label: string }> = {
  "stay-longer": { minNights: 4, roomDiscount: 0.2, label: "Stay Longer — 20% off" },
};

export type QuoteInput = {
  stay: Stay;
  nights: number;
  guests: number;
  extras: Extra[];
  experiences: Experience[];
  offer?: string | null;
};

export type QuoteLine = { label: string; amount: number };

export type Quote = {
  nights: number;
  roomTotal: number;
  discount: number;
  discountLabel: string | null;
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

export function calculateQuote({ stay, nights, guests, extras, experiences, offer }: QuoteInput): Quote {
  const roomTotal = stay.priceFrom * nights;

  const rule = offer ? offerRules[offer] : undefined;
  const discount = rule && nights >= rule.minNights ? Math.round(roomTotal * rule.roomDiscount) : 0;

  const lines: QuoteLine[] = [
    ...extras.map((extra) => ({
      label: extra.name,
      amount: extra.unit === "person-night" ? extra.price * guests * nights : extra.price,
    })),
    ...experiences.map((experience) => ({
      label: `${experience.title} × ${guests}`,
      amount: experience.priceFrom * guests,
    })),
  ];

  const subtotal = roomTotal - discount + lines.reduce((sum, line) => sum + line.amount, 0);
  const serviceCharge = Math.round(subtotal * SERVICE_CHARGE_RATE);

  return {
    nights,
    roomTotal,
    discount,
    discountLabel: discount ? rule!.label : null,
    lines,
    subtotal,
    serviceCharge,
    total: subtotal + serviceCharge,
  };
}

export function formatPrice(amount: number) {
  return `$${amount.toLocaleString("en-US")}`;
}
