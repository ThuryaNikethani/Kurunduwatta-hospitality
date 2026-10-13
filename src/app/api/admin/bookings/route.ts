import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { BookingError } from "@/lib/booking";
import { updateBooking, type AdminAction } from "@/lib/reservations";

const actions: AdminAction[] = ["confirm", "cancel", "mark-paid", "reopen"];

// POST /api/admin/bookings { reference, action, notes? } - staff actions on a booking.
export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let body: { reference?: string; action?: AdminAction; notes?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body.reference || !body.action || !actions.includes(body.action)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    await updateBooking(body.reference, body.action, body.notes);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof BookingError) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error("Admin update failed", error);
    return NextResponse.json({ error: "Couldn't update the booking." }, { status: 500 });
  }
}
