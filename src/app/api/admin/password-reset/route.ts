import { NextResponse, after } from "next/server";
import { sendEmail } from "@/lib/email";
import { passwordResetToStaff } from "@/lib/email-templates";
import { getAdminLanguage } from "@/lib/i18n/admin-server";
import { siteOrigin } from "@/lib/payments";
import { signToken, verifyToken } from "@/lib/payments/token";
import { rateLimit } from "@/lib/rate-limit";
import { StaffError, findActiveStaffByEmail, getStaff, logActivity, setStaffPassword } from "@/lib/staff";
import { spamCheckFailed, verifyTurnstile } from "@/lib/turnstile";

type ResetToken = { staffId: number; v: number };
const LINK_SECONDS = 60 * 60;

// POST /api/admin/password-reset
//   { action: "request", email }        - emails a reset link if an active account has this email
//   { action: "reset", token, password } - sets the new password from that link
// The answer to "request" is the same either way, and the email is sent after the
// response, so nobody can tell which emails have accounts. A link works once (the new
// password changes the session version it was made for), expires in an hour, and
// stops working if the account is disabled. Two-step verification still applies.
export async function POST(request: Request) {
  let body: { action?: string; email?: string; token?: string; password?: string; turnstileToken?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (body.action === "request") {
    const limited = rateLimit(request, "password-reset", 5, 900);
    if (limited) return limited;
    if (!(await verifyTurnstile(body.turnstileToken, request))) {
      return NextResponse.json({ error: spamCheckFailed }, { status: 400 });
    }

    const email = String(body.email ?? "");
    const origin = siteOrigin(request);
    // In the admin language this browser is set to (English if it was never switched)
    const language = await getAdminLanguage();
    after(async () => {
      try {
        const staff = await findActiveStaffByEmail(email);
        if (!staff) return;
        const token = signToken<ResetToken>({ staffId: staff.id, v: staff.sessionVersion }, LINK_SECONDS, "reset");
        await sendEmail({ to: staff.email, ...passwordResetToStaff(staff.name, `${origin}/admin/reset-password?t=${encodeURIComponent(token)}`, language) });
        await logActivity(staff.name, "Asked for a password reset email", staff.email);
      } catch (error) {
        console.error("Password reset email failed", error);
      }
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "reset") {
    const limited = rateLimit(request, "password-reset-confirm", 10, 900);
    if (limited) return limited;

    const link = verifyToken<ResetToken>(body.token, "reset");
    const staff = link ? await getStaff(link.staffId) : null;
    if (!link || !staff || !staff.active || staff.sessionVersion !== link.v) {
      return NextResponse.json({ error: "This reset link has expired or was already used. Please ask for a new one." }, { status: 400 });
    }
    try {
      await setStaffPassword(staff.id, String(body.password ?? ""));
    } catch (error) {
      if (error instanceof StaffError) return NextResponse.json({ error: error.message }, { status: 400 });
      throw error;
    }
    await logActivity(staff.name, "Reset own password by email", staff.email);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid request." }, { status: 400 });
}
