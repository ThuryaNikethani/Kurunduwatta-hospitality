import { NextResponse } from "next/server";
import { ADMIN_COOKIE, createSession, getAdmin, sessionMaxAge } from "@/lib/admin-auth";
import {
  StaffError,
  checkStaffCode,
  createStaff,
  findStaffByLogin,
  getStaff,
  logActivity,
  savePendingTotp,
  setStaffActive,
  setStaffPassword,
  setStaffRole,
  setTotpEnabled,
  type StaffRole,
} from "@/lib/staff";
import { newTotpSecret, totpLink } from "@/lib/totp";

type Body = {
  action?:
    | "create"
    | "set-active"
    | "set-role"
    | "reset-password"
    | "change-own-password"
    | "totp-start"
    | "totp-enable"
    | "totp-disable"
    | "totp-reset";
  id?: number;
  name?: string;
  email?: string;
  role?: StaffRole;
  active?: boolean;
  password?: string;
  currentPassword?: string;
  code?: string;
};

// POST /api/admin/staff - manage staff accounts.
// Owners add staff, disable / enable them, change roles and reset passwords.
// Everyone can change their own password and turn two-step verification on or off;
// owners can also turn it off for someone who lost their phone. While only the shared
// password exists, the one thing allowed is creating the first owner account.
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let body: Body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    // Two-step verification for your own account
    if (body.action === "totp-start" || body.action === "totp-enable" || body.action === "totp-disable") {
      if (admin.shared) return NextResponse.json({ error: "Create your owner account first." }, { status: 400 });
      if (body.action === "totp-start") {
        if (admin.totpEnabled) return NextResponse.json({ error: "Two-step verification is already on." }, { status: 400 });
        const secret = newTotpSecret();
        await savePendingTotp(admin.id, secret);
        return NextResponse.json({ secret, link: totpLink(secret, admin.email) });
      }
      // Turning it on or off both need a current code from the app.
      if (!(await checkStaffCode(admin.id, String(body.code ?? "")))) {
        return NextResponse.json({ error: "That code didn't work. Use the newest code in your authenticator app." }, { status: 400 });
      }
      const enable = body.action === "totp-enable";
      await setTotpEnabled(admin.id, enable);
      await logActivity(admin.name, enable ? "Turned on two-step verification" : "Turned off two-step verification", admin.email);
      return NextResponse.json({ ok: true });
    }

    if (body.action === "change-own-password") {
      if (admin.shared) return NextResponse.json({ error: "Create your owner account first." }, { status: 400 });
      if (!(await findStaffByLogin(admin.email, String(body.currentPassword ?? "")))) {
        return NextResponse.json({ error: "Your current password is incorrect." }, { status: 400 });
      }
      await setStaffPassword(admin.id, String(body.password ?? ""));
      await logActivity(admin.name, "Changed own password", admin.email);
      // The new password signed out every session, this one included: start a fresh one.
      const response = NextResponse.json({ ok: true });
      const me = await getStaff(admin.id);
      if (me) {
        response.cookies.set(ADMIN_COOKIE, await createSession(me), {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: sessionMaxAge,
        });
      }
      return response;
    }

    if (admin.role !== "owner") return NextResponse.json({ error: "Only an owner can manage staff." }, { status: 403 });

    if (body.action === "create") {
      const role: StaffRole = admin.shared ? "owner" : (body.role ?? "staff");
      await createStaff({ name: String(body.name ?? ""), email: String(body.email ?? ""), role, password: String(body.password ?? "") });
      await logActivity(admin.name, `Added ${role} account`, String(body.email ?? "").trim().toLowerCase(), String(body.name ?? "").trim());
      // The shared-password session ends once the first account exists.
      return NextResponse.json({ ok: true, signInAgain: admin.shared });
    }

    if (admin.shared) return NextResponse.json({ error: "Create your owner account first." }, { status: 400 });

    const target = Number.isInteger(body.id) ? await getStaff(body.id!) : null;
    if (!target) return NextResponse.json({ error: "Staff member not found." }, { status: 404 });
    if (target.id === admin.id && body.action !== "reset-password") {
      return NextResponse.json({ error: "You can't change your own access. Ask another owner." }, { status: 400 });
    }

    if (body.action === "set-active") {
      await setStaffActive(target.id, body.active === true);
      await logActivity(admin.name, body.active ? "Enabled account" : "Disabled account", target.email, target.name);
    } else if (body.action === "set-role") {
      await setStaffRole(target.id, body.role as StaffRole);
      await logActivity(admin.name, `Changed role to ${body.role}`, target.email, target.name);
    } else if (body.action === "totp-reset") {
      await setTotpEnabled(target.id, false);
      await logActivity(admin.name, "Turned off two-step verification", target.email, target.name);
    } else if (body.action === "reset-password") {
      if (target.id === admin.id) return NextResponse.json({ error: "Use 'Change my password' instead." }, { status: 400 });
      await setStaffPassword(target.id, String(body.password ?? ""));
      await logActivity(admin.name, "Reset password", target.email, target.name);
    } else {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof StaffError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Staff update failed", error);
    return NextResponse.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}
