// Payment gateway adapters (server only).
//
// PAYMENT_PROVIDER chooses the gateway. Right now only "test" exists: a built-in
// test gateway page (/payment/test-gateway) that stands in for the company's real
// gateway so the whole flow can be tried without real money.
//
// To connect the real gateway, add an adapter here that:
//   1. createCheckout(): builds the gateway's payment request (redirect URL or form
//      fields, signed the way the gateway's integration guide describes), using
//      urls.returnUrl / urls.cancelUrl / urls.notifyUrl;
//   2. verifyNotification(): checks the gateway's server-to-server callback
//      (signature / hash from the guide) and returns the result.
// Then set PAYMENT_PROVIDER to its name and add its keys to .env.local.
import { createHash } from "node:crypto";
import { getStay } from "@/lib/cms";
import { getBooking } from "@/lib/reservations";
import type { CheckoutAction, PaymentOrder, PaymentStatus } from "./types";
import { signToken } from "./token";

export type CheckoutUrls = { returnUrl: string; cancelUrl: string; notifyUrl: string };

export type VerifiedNotification = {
  reference: string;
  status: PaymentStatus;
  amountCents: number;
  order?: PaymentOrder; // when the gateway echoes back our custom data
};

export interface PaymentProvider {
  name: string;
  label: string;
  createCheckout(order: PaymentOrder, urls: CheckoutUrls): Promise<CheckoutAction>;
  verifyNotification?(request: Request): Promise<VerifiedNotification | null>;
}

// Built-in test gateway - no real card is charged.
const testProvider: PaymentProvider = {
  name: "test",
  label: "Test payment gateway",
  async createCheckout(order, urls) {
    const session = signToken(order, 60 * 60); // valid for 1 hour
    const url = new URL("/payment/test-gateway", urls.returnUrl);
    url.searchParams.set("session", session);
    return { type: "redirect", url: url.toString() };
  },
};

// PayHere (payhere.lk). Uses the sandbox until PAYMENT_SANDBOX is set to "false".
// Keys: PAYMENT_MERCHANT_ID and PAYMENT_MERCHANT_SECRET (PayHere > Integrations).
const md5 = (text: string) => createHash("md5").update(text).digest("hex").toUpperCase();

function payhereKeys() {
  const merchantId = process.env.PAYMENT_MERCHANT_ID;
  const secret = process.env.PAYMENT_MERCHANT_SECRET;
  if (!merchantId || !secret) throw new Error("PAYMENT_MERCHANT_ID and PAYMENT_MERCHANT_SECRET must be set for PayHere.");
  return { merchantId, secretHash: md5(secret) };
}

const payhereProvider: PaymentProvider = {
  name: "payhere",
  label: "PayHere",
  async createCheckout(order, urls) {
    const { merchantId, secretHash } = payhereKeys();
    const amount = (order.amountCents / 100).toFixed(2);
    const [firstName, ...rest] = order.guestName.trim().split(/\s+/);
    const host = process.env.PAYMENT_SANDBOX === "false" ? "https://www.payhere.lk" : "https://sandbox.payhere.lk";
    return {
      type: "form",
      action: `${host}/pay/checkout`,
      fields: {
        merchant_id: merchantId,
        return_url: urls.returnUrl,
        cancel_url: urls.cancelUrl,
        notify_url: urls.notifyUrl,
        order_id: order.reference,
        items: `${order.stayName}, 50% advance (${order.reference})`,
        currency: order.currency,
        amount,
        first_name: firstName || "Guest",
        last_name: rest.join(" ") || "-",
        email: order.guestEmail,
        phone: order.guestPhone || "-",
        address: "Kurunduwatta Villa & Cottages",
        city: "Pitigala",
        country: "Sri Lanka",
        hash: md5(`${merchantId}${order.reference}${amount}${order.currency}${secretHash}`),
      },
    };
  },
  async verifyNotification(request) {
    const { merchantId, secretHash } = payhereKeys();
    const form = await request.formData();
    const get = (key: string) => String(form.get(key) ?? "");
    const [orderId, amount, currency, statusCode] = [get("order_id"), get("payhere_amount"), get("payhere_currency"), get("status_code")];
    if (get("merchant_id") !== merchantId) return null;
    if (get("md5sig") !== md5(`${merchantId}${orderId}${amount}${currency}${statusCode}${secretHash}`)) return null;

    const status: PaymentStatus = statusCode === "2" ? "paid" : statusCode === "-1" ? "cancelled" : "failed";
    const amountCents = Math.round(Number(amount) * 100);
    const result: VerifiedNotification = { reference: get("payment_id") || orderId, status, amountCents };

    // PayHere may send the same notification more than once: record a payment only once.
    const booking = await getBooking(orderId);
    if (status !== "paid" || currency !== "USD" || !booking || booking.paymentStatus === "paid") return result;
    const stay = await getStay(booking.staySlug);
    result.order = {
      reference: booking.reference,
      amountCents,
      currency: "USD",
      totalCents: booking.totalCents,
      guestName: booking.guestName,
      guestEmail: booking.guestEmail,
      guestPhone: booking.guestPhone,
      stayName: stay?.name ?? booking.staySlug,
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
    };
    return result;
  },
};

const providers: Record<string, PaymentProvider> = { test: testProvider, payhere: payhereProvider };

export function getPaymentProvider(name = process.env.PAYMENT_PROVIDER || "test"): PaymentProvider | null {
  return providers[name] ?? null;
}

export const isTestGateway = () => (process.env.PAYMENT_PROVIDER || "test") === "test";
