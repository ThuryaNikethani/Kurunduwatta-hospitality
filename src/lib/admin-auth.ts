// Admin login (server only). Each staff member signs in with their own email and
// password (see ./staff), plus a code from their authenticator app if they turned
// two-step verification on. Until the first account exists, the shared ADMIN_PASSWORD
// signs in instead, so the owner can create it. Sessions are signed, http-only cookies
// that last 12 hours, each backed by a database row so signing out really ends it.
import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { signToken, verifyToken } from "./payments/token";
import { SESSION_HOURS, countStaff, createSessionRecord, getSessionStaff, revokeSession, type StaffMember, type StaffRole } from "./staff";

export const ADMIN_COOKIE = "kv_admin";
const SESSION_SECONDS = 60 * 60 * SESSION_HOURS;

export type Admin = { id: number; name: string; email: string; role: StaffRole; shared: boolean; totpEnabled: boolean };

type Session = { role: string; staffId?: number; v?: number; sid?: string };

function adminPassword() {
  const value = process.env.ADMIN_PASSWORD;
  if (value) return value;
  if (process.env.NODE_ENV === "production") return null; // admin disabled until a password is set
  return "admin"; // local development only
}

// The shared password - only accepted while there are no staff accounts.
export function checkPassword(given: string) {
  const expected = adminPassword();
  if (!expected) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function createSession(staff?: StaffMember) {
  if (!staff) return signToken<Session>({ role: "admin" }, SESSION_SECONDS, "admin");
  const sid = await createSessionRecord(staff.id);
  return signToken<Session>({ role: "admin", staffId: staff.id, v: staff.sessionVersion, sid }, SESSION_SECONDS, "admin");
}
export const sessionMaxAge = SESSION_SECONDS;

// The signed-in staff member, or null. A disabled account or a reset password
// ends the session straight away.
export async function getAdmin(): Promise<Admin | null> {
  const store = await cookies();
  const session = verifyToken<Session>(store.get(ADMIN_COOKIE)?.value, "admin");
  if (session?.role !== "admin") return null;

  if (session.staffId) {
    if (!session.sid) return null;
    const staff = await getSessionStaff(session.sid, session.staffId);
    if (!staff || !staff.active || staff.sessionVersion !== session.v) return null;
    return { id: staff.id, name: staff.name, email: staff.email, role: staff.role, shared: false, totpEnabled: staff.totpEnabled };
  }

  // Shared-password session: only valid while no staff accounts exist yet.
  if ((await countStaff()) > 0) return null;
  return { id: 0, name: "Shared password", email: "", role: "owner", shared: true, totpEnabled: false };
}

// Signing out: ends this session on the server, not just in the browser.
export async function endSession() {
  const store = await cookies();
  const session = verifyToken<Session>(store.get(ADMIN_COOKIE)?.value, "admin");
  if (session?.sid) await revokeSession(session.sid);
}

export async function isAdmin() {
  return (await getAdmin()) !== null;
}

export const usingDevPassword = () => !process.env.ADMIN_PASSWORD && process.env.NODE_ENV !== "production";
