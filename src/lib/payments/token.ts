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

const encode = (data: string) => Buffer.from(data).toString("base64url");
const decode = (data: string) => Buffer.from(data, "base64url").toString("utf8");
const hmac = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

export function signToken<T extends object>(payload: T, ttlSeconds: number): string {
  const body = encode(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds }));
  return `${body}.${hmac(body)}`;
}

export function verifyToken<T extends object>(token: string | null | undefined): (T & { exp: number }) | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = Buffer.from(hmac(body));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const payload = JSON.parse(decode(body)) as T & { exp: number };
    return payload.exp > Date.now() / 1000 ? payload : null;
  } catch {
    return null;
  }
}
