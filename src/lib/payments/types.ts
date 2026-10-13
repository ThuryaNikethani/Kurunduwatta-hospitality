// Shared payment types (safe to import in the browser).

// Everything needed to take the 50% advance for one booking.
export type PaymentOrder = {
  reference: string; // booking reference, e.g. KV-4X66HP
  amountCents: number; // 50% advance, in cents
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
