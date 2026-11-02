import { NextResponse } from "next/server";
import { ADMIN_COOKIE, checkPassword, createSession, sessionMaxAge } from "@/lib/admin-auth";

// Wrong passwords per address. Kept in this server's memory only, so it slows guessing
// down rather than stopping it; a Vercel Firewall rate limit is the stronger guard.
const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, { count: number; since: number }>();

function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

// POST /api/admin/login { password } - starts a staff session.
export async function POST(request: Request) {
  const ip = clientIp(request);
  const now = Date.now();
  const record = failures.get(ip);
  if (record && now - record.since > WINDOW_MS) failures.delete(ip);
  if (record && now - record.since <= WINDOW_MS && record.count >= MAX_FAILURES) {
    return NextResponse.json({ error: "Too many attempts. Please wait 15 minutes and try again." }, { status: 429 });
  }

  let password = "";
  try {
    password = String((await request.json()).password ?? "");
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!checkPassword(password)) {
    const current = failures.get(ip);
    failures.set(ip, current ? { ...current, count: current.count + 1 } : { count: 1, since: now });
    if (failures.size > 5000) failures.clear(); // don't let the list grow without end
    await new Promise((resolve) => setTimeout(resolve, 600)); // slow down guessing
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  failures.delete(ip);

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, createSession(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionMaxAge,
  });
  return response;
}

// DELETE /api/admin/login - signs out.
export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(ADMIN_COOKIE);
  return response;
}
