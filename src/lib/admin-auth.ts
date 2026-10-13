// Admin login (server only): one shared staff password (ADMIN_PASSWORD) and a
// signed, http-only session cookie that lasts 12 hours.
import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { signToken, verifyToken } from "./payments/token";

export const ADMIN_COOKIE = "kv_admin";
const SESSION_SECONDS = 60 * 60 * 12;

function adminPassword() {
  const value = process.env.ADMIN_PASSWORD;
  if (value) return value;
  if (process.env.NODE_ENV === "production") return null; // admin disabled until a password is set
  return "admin"; // local development only
}

export function checkPassword(given: string) {
  const expected = adminPassword();
  if (!expected) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const createSession = () => signToken({ role: "admin" }, SESSION_SECONDS);
export const sessionMaxAge = SESSION_SECONDS;

export async function isAdmin() {
  const store = await cookies();
  return verifyToken<{ role: string }>(store.get(ADMIN_COOKIE)?.value)?.role === "admin";
}

export const usingDevPassword = () => !process.env.ADMIN_PASSWORD && process.env.NODE_ENV !== "production";
