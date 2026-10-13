// Payment service (server only): creates payment offers, signs results and
// sends the emails when an advance payment succeeds.
import { inbox, sendEmail } from "@/lib/email";
import { markAdvancePaid } from "@/lib/reservations";
import { paymentReceiptToGuest, paymentToHotel } from "@/lib/email-templates";
import { signToken, verifyToken } from "./token";
import type { PaymentOffer, PaymentOrder, PaymentStatus } from "./types";

export const ADVANCE_RATE = 0.5; // 50% advance confirms the reservation
const ORDER_TTL = 60 * 60 * 48; // a payment link stays valid for 48 hours
const RESULT_TTL = 60 * 60 * 24 * 7;

export function toCents(amount: number) {
  return Math.round(amount * 100);
}

export function createPaymentOffer(order: Omit<PaymentOrder, "amountCents" | "currency">): PaymentOffer {
  const amountCents = Math.round(order.totalCents * ADVANCE_RATE);
  const full: PaymentOrder = { ...order, amountCents, currency: "USD" };
  return { token: signToken(full, ORDER_TTL), amountCents, currency: "USD" };
}

export const readOrder = (token: string | null | undefined) => verifyToken<PaymentOrder>(token);

// Details printed on the downloadable receipt (only for successful payments).
export type PaymentReceipt = {
  order: PaymentOrder;
  transactionId: string;
  gateway: string;
  paidAt: string; // ISO date-time
  test: boolean; // paid through the built-in test gateway
};

export type PaymentResult = {
  reference: string;
  status: PaymentStatus;
  amountCents: number;
  currency: "USD";
  retry?: string; // order token, so a failed / cancelled payment can be tried again
  receipt?: PaymentReceipt;
};

export const signResult = (result: PaymentResult) => signToken(result, RESULT_TTL);
export const readResult = (token: string | null | undefined) => verifyToken<PaymentResult>(token);

// Called once the gateway confirms the advance was paid.
export async function recordSuccessfulPayment(order: PaymentOrder, gateway: string, transactionId: string) {
  await markAdvancePaid(order.reference, transactionId);
  await sendEmail({ to: inbox.bookings(), ...paymentToHotel(order, gateway, transactionId) });
  await sendEmail({ to: order.guestEmail, ...paymentReceiptToGuest(order, transactionId) }).catch((error) =>
    console.error("Payment receipt to guest failed", error),
  );
}

// Absolute site address for gateway return / notify URLs.
export function siteOrigin(request: Request) {
  return process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
}
