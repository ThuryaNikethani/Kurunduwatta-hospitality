// Staff accounts and the admin activity log (server only).
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { getDb } from "./db";
import { checkTotp } from "./totp";

const scryptAsync = (password: string, salt: Buffer, keylen: number, options: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) => scrypt(password, salt, keylen, options, (error, key) => (error ? reject(error) : resolve(key))));

export const staffRoles = ["owner", "staff"] as const;
export type StaffRole = (typeof staffRoles)[number];

export type StaffMember = {
  id: number;
  name: string;
  email: string;
  role: StaffRole;
  active: boolean;
  sessionVersion: number;
  totpEnabled: boolean;
  createdAt: string;
};

export class StaffError extends Error {}

export const MIN_PASSWORD = 10;

// ---------- Passwords ----------

// Stored as "scrypt$<N>$<salt>$<hash>", never the password itself. Hashes made before
// the cost was raised ("scrypt$<salt>$<hash>", N = 16384) still work and are upgraded
// at the next sign-in.
const COST = 32768;
const OLD_COST = 16384;
const options = (N: number): ScryptOptions => ({ N, r: 8, p: 1, maxmem: 128 * N * 8 * 2 });

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64, options(COST));
  return `scrypt$${COST}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

function parseHash(stored: string) {
  const parts = stored.split("$");
  if (parts[0] !== "scrypt") return null;
  if (parts.length === 3) return { N: OLD_COST, salt: parts[1], hash: parts[2] };
  if (parts.length === 4 && Number.isInteger(Number(parts[1]))) return { N: Number(parts[1]), salt: parts[2], hash: parts[3] };
  return null;
}

export async function verifyPassword(password: string, stored: string) {
  const parsed = parseHash(stored);
  if (!parsed) return false;
  const expected = Buffer.from(parsed.hash, "base64");
  const given = await scryptAsync(password, Buffer.from(parsed.salt, "base64"), expected.length, options(parsed.N));
  return timingSafeEqual(expected, given);
}

const needsRehash = (stored: string) => parseHash(stored)?.N !== COST;

// Checked against when the email is unknown, so a wrong email takes as long as a wrong password.
let dummyHash: Promise<string> | null = null;

function checkNewPassword(password: string) {
  if (password.length < MIN_PASSWORD) throw new StaffError(`Please use a password of at least ${MIN_PASSWORD} characters.`);
  if (password.length > 200) throw new StaffError("Please use a shorter password.");
}

// ---------- Accounts ----------

const COLUMNS = `id, name, email, role, active, session_version AS "sessionVersion", totp_enabled AS "totpEnabled", created_at::text AS "createdAt"`;
const normalEmail = (email: string) => email.trim().toLowerCase();

export async function countStaff() {
  const db = await getDb();
  const [row] = await db.query<{ count: number }>("SELECT COUNT(*)::int AS count FROM staff");
  return row?.count ?? 0;
}

export async function listStaff(): Promise<StaffMember[]> {
  const db = await getDb();
  return db.query<StaffMember>(`SELECT ${COLUMNS} FROM staff ORDER BY active DESC, role, name`);
}

export async function getStaff(id: number): Promise<StaffMember | null> {
  const db = await getDb();
  const [row] = await db.query<StaffMember>(`SELECT ${COLUMNS} FROM staff WHERE id = $1`, [id]);
  return row ?? null;
}

// Checks an email and password. Disabled accounts can't sign in.
export async function findStaffByLogin(email: string, password: string): Promise<StaffMember | null> {
  const db = await getDb();
  const [row] = await db.query<StaffMember & { passwordHash: string }>(
    `SELECT ${COLUMNS}, password_hash AS "passwordHash" FROM staff WHERE email = $1`,
    [normalEmail(email)],
  );
  if (!row) {
    dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
    await verifyPassword(password, await dummyHash);
    return null;
  }
  if (!(await verifyPassword(password, row.passwordHash)) || !row.active) return null;
  if (needsRehash(row.passwordHash)) {
    await db.query("UPDATE staff SET password_hash = $2 WHERE id = $1", [row.id, await hashPassword(password)]);
  }
  const { passwordHash: _, ...member } = row;
  return member;
}

// For "Forgot password?": an active account with this email, or null.
export async function findActiveStaffByEmail(email: string): Promise<StaffMember | null> {
  const db = await getDb();
  const [row] = await db.query<StaffMember>(`SELECT ${COLUMNS} FROM staff WHERE email = $1 AND active`, [normalEmail(email)]);
  return row ?? null;
}

// ---------- Two-step verification ----------

// Checks a code from the person's authenticator app and marks it used.
export async function checkStaffCode(id: number, code: string): Promise<boolean> {
  const db = await getDb();
  const [row] = await db.query<{ secret: string | null; lastStep: string }>(
    `SELECT totp_secret AS secret, totp_last_step::text AS "lastStep" FROM staff WHERE id = $1`,
    [id],
  );
  if (!row?.secret) return false;
  const step = checkTotp(row.secret, code, Number(row.lastStep));
  if (step === null) return false;
  await db.query("UPDATE staff SET totp_last_step = $2 WHERE id = $1", [id, step]);
  return true;
}

// Setting up: the secret is saved first and only switched on once a code from it is confirmed.
export async function savePendingTotp(id: number, secret: string) {
  const db = await getDb();
  await db.query("UPDATE staff SET totp_secret = $2, totp_enabled = false, totp_last_step = 0, updated_at = now() WHERE id = $1", [id, secret]);
}

export async function setTotpEnabled(id: number, enabled: boolean) {
  const db = await getDb();
  await db.query(
    `UPDATE staff SET totp_enabled = $2, ${enabled ? "" : "totp_secret = NULL, totp_last_step = 0, "}updated_at = now() WHERE id = $1`,
    [id, enabled],
  );
}

// ---------- Sessions ----------

export const SESSION_HOURS = 12;

export async function createSessionRecord(staffId: number) {
  const id = randomBytes(24).toString("base64url");
  const db = await getDb();
  await db.query("DELETE FROM admin_sessions WHERE expires_at < now() - interval '1 day'");
  await db.query(`INSERT INTO admin_sessions (id, staff_id, expires_at) VALUES ($1, $2, now() + interval '${SESSION_HOURS} hours')`, [id, staffId]);
  return id;
}

// The staff member for a live session: not signed out, not expired, account active.
export async function getSessionStaff(sessionId: string, staffId: number): Promise<StaffMember | null> {
  const db = await getDb();
  const [row] = await db.query<StaffMember>(
    `SELECT s.id, s.name, s.email, s.role, s.active, s.session_version AS "sessionVersion", s.totp_enabled AS "totpEnabled",
            s.created_at::text AS "createdAt"
       FROM admin_sessions a JOIN staff s ON s.id = a.staff_id
      WHERE a.id = $1 AND a.staff_id = $2 AND a.revoked_at IS NULL AND a.expires_at > now()`,
    [sessionId, staffId],
  );
  return row ?? null;
}

export async function revokeSession(sessionId: string) {
  const db = await getDb();
  await db.query("UPDATE admin_sessions SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL", [sessionId]);
}

export async function createStaff(input: { name: string; email: string; role: StaffRole; password: string }) {
  const name = input.name.trim();
  const email = normalEmail(input.email);
  if (!name || name.length > 80) throw new StaffError("Please enter the staff member's name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw new StaffError("Please enter a valid email address.");
  if (!staffRoles.includes(input.role)) throw new StaffError("Please choose a role.");
  checkNewPassword(input.password);

  const db = await getDb();
  const [existing] = await db.query("SELECT 1 FROM staff WHERE email = $1", [email]);
  if (existing) throw new StaffError("There is already an account with this email.");
  await db.query("INSERT INTO staff (name, email, role, password_hash) VALUES ($1, $2, $3, $4)", [
    name,
    email,
    input.role,
    await hashPassword(input.password),
  ]);
}

export async function setStaffActive(id: number, active: boolean) {
  const db = await getDb();
  await db.query("UPDATE staff SET active = $2, updated_at = now() WHERE id = $1", [id, active]);
}

export async function setStaffRole(id: number, role: StaffRole) {
  if (!staffRoles.includes(role)) throw new StaffError("Please choose a role.");
  const db = await getDb();
  await db.query("UPDATE staff SET role = $2, updated_at = now() WHERE id = $1", [id, role]);
}

// A new password also signs the person out on every device.
export async function setStaffPassword(id: number, password: string) {
  checkNewPassword(password);
  const db = await getDb();
  await db.query(
    "UPDATE staff SET password_hash = $2, session_version = session_version + 1, updated_at = now() WHERE id = $1",
    [id, await hashPassword(password)],
  );
}

// ---------- Activity log ----------

export type Activity = { id: number; staffName: string; action: string; target: string; details: string; createdAt: string };

export async function logActivity(staffName: string, action: string, target = "", details = "") {
  try {
    const db = await getDb();
    await db.query("INSERT INTO activity_log (staff_name, action, target, details) VALUES ($1, $2, $3, $4)", [
      staffName,
      action,
      target,
      details.slice(0, 500),
    ]);
  } catch (error) {
    // The action itself already happened; a missing log line shouldn't undo it.
    console.error("Activity log failed", error);
  }
}

const ACTIVITY = `id, staff_name AS "staffName", action, target, details, created_at::text AS "createdAt"`;

export async function activityFor(targets: string[]): Promise<Activity[]> {
  if (targets.length === 0) return [];
  const db = await getDb();
  return db.query<Activity>(
    `SELECT ${ACTIVITY} FROM activity_log
      WHERE target IN (SELECT jsonb_array_elements_text($1::text::jsonb)) ORDER BY created_at`,
    [JSON.stringify(targets)],
  );
}

export async function recentActivity(limit = 50): Promise<Activity[]> {
  const db = await getDb();
  return db.query<Activity>(`SELECT ${ACTIVITY} FROM activity_log ORDER BY created_at DESC LIMIT $1`, [limit]);
}
