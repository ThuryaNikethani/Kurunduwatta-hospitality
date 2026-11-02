import { NextResponse } from "next/server";
import { ADMIN_COOKIE, checkPassword, createSession, endSession, getAdmin, sessionMaxAge } from "@/lib/admin-auth";
import { checkStaffCode, countStaff, findStaffByLogin, logActivity, type StaffMember } from "@/lib/staff";

// Wrong passwords per address. Kept in this server's memory only, so it slows guessing
// down rather than stopping it; a Vercel Firewall rate limit is the stronger guard.
const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, { count: number; since: number }>();

function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

// POST /api/admin/login { email?, password, code? } - starts a staff session. Email and
// password once staff accounts exist (plus the authenticator code for accounts with
// two-step verification); before that, the shared ADMIN_PASSWORD on its own.
export async function POST(request: Request) {
  const ip = clientIp(request);
  const now = Date.now();
  const record = failures.get(ip);
  if (record && now - record.since > WINDOW_MS) failures.delete(ip);
  if (record && now - record.since <= WINDOW_MS && record.count >= MAX_FAILURES) {
    return NextResponse.json({ error: "Too many attempts. Please wait 15 minutes and try again." }, { status: 429 });
  }

  let email = "";
  let password = "";
  let code = "";
  try {
    const body = await request.json();
    email = String(body.email ?? "");
    password = String(body.password ?? "");
    code = String(body.code ?? "");
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  let staff: StaffMember | null = null;
  let ok = false;
  if ((await countStaff()) > 0) {
    staff = email && password ? await findStaffByLogin(email, password) : null;
    ok = staff !== null;
  } else {
    ok = checkPassword(password);
  }

  const fail = async (body: Record<string, unknown>) => {
    const current = failures.get(ip);
    failures.set(ip, current ? { ...current, count: current.count + 1 } : { count: 1, since: now });
    if (failures.size > 5000) failures.clear(); // don't let the list grow without end
    await new Promise((resolve) => setTimeout(resolve, 600)); // slow down guessing
    return NextResponse.json(body, { status: 401 });
  };

  if (!ok) return fail({ error: email ? "Incorrect email or password." : "Incorrect password." });

  // Two-step verification: the password was right, now the authenticator code is needed.
  if (staff?.totpEnabled) {
    if (!code) return NextResponse.json({ needCode: true, error: "Enter the 6-digit code from your authenticator app." }, { status: 401 });
    if (!(await checkStaffCode(staff.id, code))) {
      return fail({ needCode: true, error: "That code didn't work. Use the newest code in your authenticator app." });
    }
  }

  failures.delete(ip);
  if (staff) await logActivity(staff.name, staff.totpEnabled ? "Signed in (with two-step code)" : "Signed in");

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, await createSession(staff ?? undefined), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionMaxAge,
  });
  return response;
}

// DELETE /api/admin/login - signs out, ending the session on the server too.
export async function DELETE() {
  const admin = await getAdmin().catch(() => null);
  await endSession().catch((error) => console.error("Ending the session failed", error));
  if (admin && !admin.shared) await logActivity(admin.name, "Signed out");
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(ADMIN_COOKIE);
  return response;
}
