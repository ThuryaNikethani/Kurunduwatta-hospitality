// Staff accounts and the admin activity log (server only).
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { getDb } from "./db";

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

export const staffRoles = ["owner", "staff"] as const;
export type StaffRole = (typeof staffRoles)[number];

export type StaffMember = {
  id: number;
  name: string;
  email: string;
  role: StaffRole;
  active: boolean;
  sessionVersion: number;
  createdAt: string;
};

export class StaffError extends Error {}

export const MIN_PASSWORD = 10;

// ---------- Passwords ----------

// Stored as "scrypt$<salt>$<hash>", never the password itself.
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const given = await scryptAsync(password, Buffer.from(salt, "base64"), expected.length);
  return timingSafeEqual(expected, given);
}

function checkNewPassword(password: string) {
  if (password.length < MIN_PASSWORD) throw new StaffError(`Please use a password of at least ${MIN_PASSWORD} characters.`);
  if (password.length > 200) throw new StaffError("Please use a shorter password.");
}

// ---------- Accounts ----------

const COLUMNS = `id, name, email, role, active, session_version AS "sessionVersion", created_at::text AS "createdAt"`;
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
  if (!row || !row.active || !(await verifyPassword(password, row.passwordHash))) return null;
  const { passwordHash: _, ...member } = row;
  return member;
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
