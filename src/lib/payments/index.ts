// Payment service (server only): creates payment offers, signs results and
// sends the emails when an advance payment succeeds.
import { inbox, sendEmail } from "@/lib/email";
import { markAdvancePaid, type BookingRow } from "@/lib/reservations";
import { paymentReceiptToGuest, paymentToHotel } from "@/lib/email-templates";
import { buildReceiptPdf } from "./receipt-pdf";
import { isTestGateway } from "./providers";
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

// Link the guest can open later (e.g. from their email) to pay the advance.
export const payUrl = (origin: string, offer: PaymentOffer) => `${origin}/payment/pay?t=${encodeURIComponent(offer.token)}`;

// A fresh payment offer for a saved booking (used by the admin "Payment link" button).
export function paymentOfferForBooking(b: BookingRow, stayName: string): PaymentOffer {
  return createPaymentOffer({
    reference: b.reference,
    totalCents: b.totalCents,
    guestName: b.guestName,
    guestEmail: b.guestEmail,
    guestPhone: b.guestPhone,
    stayName,
    checkIn: b.checkIn,
    checkOut: b.checkOut,
  });
}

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

// Called once the gateway confirms the advance was paid. The guest's email
// carries the same PDF receipt they can download on the result page.
export async function recordSuccessfulPayment(order: PaymentOrder, gateway: string, transactionId: string) {
  await markAdvancePaid(order.reference, transactionId);
  await sendEmail({ to: inbox.bookings(), ...paymentToHotel(order, gateway, transactionId) });
  if (!order.guestEmail) return;

  const receipt: PaymentReceipt = {
    order,
    transactionId,
    gateway: gateway.charAt(0).toUpperCase() + gateway.slice(1),
    paidAt: new Date().toISOString(),
    test: isTestGateway(),
  };
  const pdf = await buildReceiptPdf(receipt).catch((error) => {
    console.error("Receipt PDF failed", error);
    return null;
  });
  await sendEmail({
    to: order.guestEmail,
    ...paymentReceiptToGuest(order, transactionId),
    attachments: pdf
      ? [{ filename: `Kurunduwatta-Receipt-${order.reference}.pdf`, content: pdf, contentType: "application/pdf" }]
      : undefined,
  }).catch((error) => console.error("Payment receipt to guest failed", error));
}

// Absolute site address for gateway return / notify URLs.
export function siteOrigin(request: Request) {
  return process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
}
