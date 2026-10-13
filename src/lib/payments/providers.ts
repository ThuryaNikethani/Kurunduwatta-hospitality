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

const providers: Record<string, PaymentProvider> = { test: testProvider };

export function getPaymentProvider(name = process.env.PAYMENT_PROVIDER || "test"): PaymentProvider | null {
  return providers[name] ?? null;
}

export const isTestGateway = () => (process.env.PAYMENT_PROVIDER || "test") === "test";
