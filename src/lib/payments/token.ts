// Signed tokens for payments (server only).
// Amounts, booking references and results travel through the browser, so every
// payload is signed with PAYMENT_SIGNING_SECRET and checked before it is trusted.
import { createHmac, timingSafeEqual } from "node:crypto";

function secret() {
  const value = process.env.PAYMENT_SIGNING_SECRET;
  if (value) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error("PAYMENT_SIGNING_SECRET must be set in production.");
  }
  return "dev-only-insecure-payment-secret";
}

// Each kind of token gets its own key, so a token made for one purpose (e.g. a payment
// link) can never be accepted as another (e.g. an admin session). Admin sessions and
// password reset links use ADMIN_SESSION_SECRET when it is set; "guest" opens a booking on /my-booking.
export type TokenPurpose = "payment" | "admin" | "reset" | "guest";

function keyFor(purpose: TokenPurpose) {
  if (purpose === "payment") return secret();
  const base = process.env.ADMIN_SESSION_SECRET || secret();
  return createHmac("sha256", base).update(`kv-${purpose}-tokens`).digest();
}

const encode = (data: string) => Buffer.from(data).toString("base64url");
const decode = (data: string) => Buffer.from(data, "base64url").toString("utf8");
const hmac = (data: string, purpose: TokenPurpose) => createHmac("sha256", keyFor(purpose)).update(data).digest("base64url");

export function signToken<T extends object>(payload: T, ttlSeconds: number, purpose: TokenPurpose = "payment"): string {
  const body = encode(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds }));
  return `${body}.${hmac(body, purpose)}`;
}

export function verifyToken<T extends object>(token: string | null | undefined, purpose: TokenPurpose = "payment"): (T & { exp: number }) | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = Buffer.from(hmac(body, purpose));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const payload = JSON.parse(decode(body)) as T & { exp: number };
    return payload.exp > Date.now() / 1000 ? payload : null;
  } catch {
    return null;
  }
}
