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
import { constants, createHash, publicDecrypt, publicEncrypt } from "node:crypto";
import { getStay } from "@/lib/cms";
import { getBooking, type BookingRow } from "@/lib/reservations";
import { site } from "@/lib/site";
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
  // For gateways that send the guest's browser back with the signed result instead of
  // calling notify_url (see /api/payments/return/{provider}). `order` is always set.
  verifyReturn?(request: Request): Promise<VerifiedNotification | null>;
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
    result.order = await orderForBooking(booking, amountCents);
    return result;
  },
};

async function orderForBooking(booking: BookingRow, amountCents: number): Promise<PaymentOrder> {
  const stay = await getStay(booking.staySlug);
  return {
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
}

// WebXPay (webxpay.com). Uses its staging site until PAYMENT_SANDBOX is set to "false".
// Keys: WEBXPAY_SECRET_KEY and WEBXPAY_PUBLIC_KEY (WebXPay > Settings > Integrations).
// In the WebXPay dashboard, set the return URL to {site}/api/payments/return/webxpay.
// WebXPay has no server-to-server notification: the guest's browser posts the signed result back.
function webxpayKeys() {
  const secretKey = process.env.WEBXPAY_SECRET_KEY;
  // Vercel may store the PEM's line breaks as "\n"
  const publicKey = process.env.WEBXPAY_PUBLIC_KEY?.replace(/\\n/g, "\n");
  if (!secretKey || !publicKey) throw new Error("WEBXPAY_SECRET_KEY and WEBXPAY_PUBLIC_KEY must be set for WebXPay.");
  return { secretKey, publicKey: { key: publicKey, padding: constants.RSA_PKCS1_PADDING } };
}

const webxpayProvider: PaymentProvider = {
  name: "webxpay",
  label: "WebXPay",
  async createCheckout(order) {
    const { secretKey, publicKey } = webxpayKeys();
    const amount = (order.amountCents / 100).toFixed(2);
    // A new order id for every attempt, so a failed payment can be tried again
    const orderId = `${order.reference}-${Date.now().toString(36).toUpperCase()}`;
    const [firstName, ...rest] = order.guestName.trim().split(/\s+/);
    const phone = order.guestPhone.replace(/[^\d+]/g, "");
    const host = process.env.PAYMENT_SANDBOX === "false" ? "https://webxpay.com" : "https://stagingxpay.info";
    return {
      type: "form",
      action: `${host}/index.php?route=checkout/billing`,
      fields: {
        first_name: (firstName || "Guest").slice(0, 30),
        last_name: (rest.join(" ") || "-").slice(0, 30),
        email: order.guestEmail,
        contact_number: phone.length >= 9 && phone.length <= 20 ? phone : site.phone.replace(/[^\d+]/g, ""),
        address_line_one: "Kurunduwatta Villa & Cottages",
        city: "Pitigala",
        country: "Sri Lanka",
        process_currency: order.currency,
        cms: "PHP", // the value used in WebXPay's integration samples
        secret_key: secretKey,
        payment: publicEncrypt(publicKey, Buffer.from(`${orderId}|${amount}`)).toString("base64"),
      },
    };
  },
  async verifyReturn(request) {
    const { publicKey } = webxpayKeys();
    const form = await request.formData();
    const payment = Buffer.from(String(form.get("payment") ?? ""), "base64").toString();
    let signed = "";
    try {
      signed = publicDecrypt(publicKey, Buffer.from(String(form.get("signature") ?? ""), "base64")).toString();
    } catch {
      return null;
    }
    if (!payment || signed !== payment) return null;

    // order_id|order_reference_number|date_time|status_code|comment|payment_gateway_used
    const [orderId, transactionId, , statusCode, comment] = payment.split("|").map((v) => v.trim());
    const booking = await getBooking(orderId.slice(0, orderId.lastIndexOf("-"))).catch(() => null);
    if (!booking) return null;

    const status: PaymentStatus = statusCode === "0" || statusCode === "00" ? "paid" : "failed";
    if (status !== "paid") console.warn("WebXPay payment not approved", orderId, statusCode, comment);
    // WebXPay doesn't send the amount back; the advance we asked for is the booking's.
    return { reference: transactionId || orderId, status, amountCents: booking.advanceCents, order: await orderForBooking(booking, booking.advanceCents) };
  },
};

// PayPal (Orders API). Uses the sandbox until PAYMENT_SANDBOX is set to "false".
// Keys: PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET (developer.paypal.com > Apps & Credentials).
// The guest approves on PayPal and comes back to /api/payments/return/paypal, where the
// payment is captured server to server, so the amount comes straight from PayPal.
const paypalHost = () => (process.env.PAYMENT_SANDBOX === "false" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com");

type PaypalOrder = {
  id: string;
  status: string;
  links?: { rel: string; href: string }[];
  purchase_units?: {
    reference_id?: string;
    payments?: { captures?: { id: string; status: string; amount: { currency_code: string; value: string } }[] };
  }[];
};

async function paypal<T>(path: string, init: { method: "GET" | "POST"; body?: unknown }): Promise<{ ok: boolean; data: T }> {
  const id = process.env.PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_CLIENT_SECRET;
  if (!id || !secret) throw new Error("PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET must be set for PayPal.");

  const auth = await fetch(`${paypalHost()}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  if (!auth.ok) throw new Error(`PayPal sign-in failed (${auth.status})`);
  const { access_token } = await auth.json();

  const res = await fetch(`${paypalHost()}${path}`, {
    method: init.method,
    headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

const paypalProvider: PaymentProvider = {
  name: "paypal",
  label: "PayPal",
  async createCheckout(order, urls) {
    const { ok, data } = await paypal<PaypalOrder>("/v2/checkout/orders", {
      method: "POST",
      body: {
        intent: "CAPTURE",
        purchase_units: [
          {
            reference_id: order.reference,
            description: `${order.stayName}, 50% advance (${order.reference})`.slice(0, 127),
            amount: { currency_code: order.currency, value: (order.amountCents / 100).toFixed(2) },
          },
        ],
        payment_source: {
          paypal: {
            experience_context: {
              brand_name: "Kurunduwatta Villa & Cottages",
              shipping_preference: "NO_SHIPPING",
              user_action: "PAY_NOW",
              return_url: new URL("/api/payments/return/paypal", urls.returnUrl).toString(),
              cancel_url: urls.cancelUrl,
            },
          },
        },
      },
    });
    const approve = data.links?.find((l) => l.rel === "payer-action" || l.rel === "approve")?.href;
    if (!ok || !approve) throw new Error(`Creating the PayPal order failed: ${JSON.stringify(data)}`);
    return { type: "redirect", url: approve };
  },
  async verifyReturn(request) {
    const orderId = new URL(request.url).searchParams.get("token");
    if (!orderId) return null;
    const path = `/v2/checkout/orders/${encodeURIComponent(orderId)}`;

    // Take the payment. If the guest reloads, it's already captured, so read the order instead.
    let { ok, data } = await paypal<PaypalOrder>(`${path}/capture`, { method: "POST", body: {} });
    if (!ok) ({ ok, data } = await paypal<PaypalOrder>(path, { method: "GET" }));
    if (!ok) return null;

    const unit = data.purchase_units?.[0];
    const booking = unit?.reference_id ? await getBooking(unit.reference_id).catch(() => null) : null;
    if (!booking) return null;

    const capture = unit?.payments?.captures?.find((c) => c.status === "COMPLETED");
    const amountCents = capture ? Math.round(Number(capture.amount.value) * 100) : booking.advanceCents;
    const paid = data.status === "COMPLETED" && !!capture && capture.amount.currency_code === "USD" && amountCents >= booking.advanceCents;
    if (!paid) console.warn("PayPal payment not completed", orderId, data.status, capture?.amount);
    return { reference: capture?.id ?? orderId, status: paid ? "paid" : "failed", amountCents, order: await orderForBooking(booking, amountCents) };
  },
};

const providers: Record<string, PaymentProvider> = {
  test: testProvider,
  payhere: payhereProvider,
  webxpay: webxpayProvider,
  paypal: paypalProvider,
};

export function getPaymentProvider(name = process.env.PAYMENT_PROVIDER || "test"): PaymentProvider | null {
  return providers[name] ?? null;
}

export const isTestGateway = () => (process.env.PAYMENT_PROVIDER || "test") === "test";
