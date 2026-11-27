import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin-auth";
import { CheckInError, saveCheckIn } from "@/lib/checkin-store";
import { logActivity } from "@/lib/staff";

// POST /api/admin/check-ins - save a guest check-in form: { form } for a new one,
// { id, form } to update a saved one.
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let body: { id?: unknown; form?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const id = body.id === undefined || body.id === null ? null : Number(body.id);
  if (id !== null && (!Number.isInteger(id) || id < 1)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  try {
    const savedId = await saveCheckIn(id, body.form, admin.name);
    const form = body.form as { guestName?: string; bookingReference?: string };
    await logActivity(admin.name, id === null ? "Filled check-in form" : "Updated check-in form", form.bookingReference || `check-in:${savedId}`, form.guestName ?? "");
    return NextResponse.json({ id: savedId }, { status: id === null ? 201 : 200 });
  } catch (error) {
    if (error instanceof CheckInError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Saving check-in form failed", error);
    return NextResponse.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}
