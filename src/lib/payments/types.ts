// Shared payment types (safe to import in the browser).

// Everything needed to take a payment for one booking: the 50% advance, or for a
// walk-in guest ("full") everything still to pay.
export type PaymentOrder = {
  reference: string; // booking reference, e.g. KV-4X66HP
  kind?: "advance" | "full"; // missing = advance (links made before walk-ins could pay)
  amountCents: number; // amount to pay now, in cents
  currency: "USD";
  totalCents: number; // full booking total, for the receipt
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  stayName: string;
  checkIn: string;
  checkOut: string;
};

export type PaymentStatus = "paid" | "failed" | "cancelled";

// A walk-in guest pays the whole stay (or the rest of it), not a 50% advance.
export const isFullPayment = (order: { kind?: string } | null | undefined) => order?.kind === "full";

// Returned to the booking page so it can offer "Pay advance now".
export type PaymentOffer = {
  token: string; // signed PaymentOrder
  amountCents: number;
  currency: "USD";
};

// How the browser should hand over to the gateway: a plain redirect,
// or a form POST (many Sri Lankan bank / IPG gateways use a form POST).
export type CheckoutAction =
  | { type: "redirect"; url: string }
  | { type: "form"; action: string; fields: Record<string, string> };
