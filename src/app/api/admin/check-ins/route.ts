import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin-auth";
import { CheckInError, createGuestLink, saveCheckIn } from "@/lib/checkin-store";
import { logActivity } from "@/lib/staff";

// POST /api/admin/check-ins
//  - { form } saves a new guest check-in form, { id, form, loadedAt } updates a saved one;
//  - { action: "guest-link", bookingReference } makes a link (QR code) so a walk-in guest
//    can fill their part on their own phone.
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let body: { id?: unknown; form?: unknown; loadedAt?: unknown; action?: unknown; bookingReference?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    if (body.action === "guest-link") {
      if (typeof body.bookingReference !== "string" || !body.bookingReference) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
      const id = await createGuestLink(body.bookingReference, admin.name);
      await logActivity(admin.name, "Sent check-in form to guest's phone", body.bookingReference);
      return NextResponse.json({ id });
    }

    const id = body.id === undefined || body.id === null ? null : Number(body.id);
    if (id !== null && (!Number.isInteger(id) || id < 1)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    const loadedAt = typeof body.loadedAt === "string" ? body.loadedAt : undefined;
    const savedId = await saveCheckIn(id, body.form, admin.name, loadedAt);
    const form = body.form as { guestName?: string; bookingReference?: string };
    await logActivity(admin.name, id === null ? "Filled check-in form" : "Updated check-in form", form.bookingReference || `check-in:${savedId}`, form.guestName ?? "");
    return NextResponse.json({ id: savedId }, { status: id === null ? 201 : 200 });
  } catch (error) {
    if (error instanceof CheckInError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Saving check-in form failed", error);
    return NextResponse.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}
