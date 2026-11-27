import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin-auth";
import { BookingError, sriLankaToday } from "@/lib/booking";
import { checkAvailability, createBlock, createManualBooking, type BlockInput, type ManualBookingInput } from "@/lib/reservations";
import { logActivity } from "@/lib/staff";

type WalkInInput = Omit<ManualBookingInput, "checkIn" | "checkOut" | "source" | "confirmed"> & { nights: number };
type Body = ({ type: "booking" } & ManualBookingInput) | ({ type: "block" } & BlockInput) | ({ type: "walk-in" } & WalkInInput);

const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

// GET /api/admin/manual-bookings?nights=2&guests=2 - which rooms are free from tonight
// (Sri Lanka date), for a guest who walks in without a booking.
export async function GET(request: Request) {
  if (!(await getAdmin())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const nights = Number(params.get("nights"));
  const guests = Number(params.get("guests"));
  if (!Number.isInteger(nights) || nights < 1 || nights > 60 || !Number.isInteger(guests) || guests < 1 || guests > 30) {
    return NextResponse.json({ error: "Please check the nights and guests." }, { status: 400 });
  }
  const checkIn = sriLankaToday();
  const checkOut = addDays(checkIn, nights);
  const results = await checkAvailability({ checkIn, checkOut, adults: guests, children: 0 });
  return NextResponse.json({ checkIn, checkOut, results });
}

// POST /api/admin/manual-bookings - staff add a phone / WhatsApp / walk-in booking,
// or block dates (maintenance, private use). Both are refused if the room is taken.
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
    if (body.type === "booking") {
      const saved = await createManualBooking(body);
      await logActivity(admin.name, "Added booking", saved.reference, body.source);
      return NextResponse.json(saved, { status: 201 });
    }
    if (body.type === "walk-in") {
      // A walk-in always starts today (Sri Lanka) and is confirmed: the guest is at Reception.
      const nights = Number(body.nights);
      if (!Number.isInteger(nights) || nights < 1 || nights > 60) return NextResponse.json({ error: "Please check the number of nights." }, { status: 400 });
      const checkIn = sriLankaToday();
      const saved = await createManualBooking({
        ...body,
        checkIn,
        checkOut: addDays(checkIn, nights),
        source: "walk-in",
        confirmed: true,
        advancePaid: body.advancePaid === true,
        paidInFull: body.paidInFull === true,
      });
      const paid = body.paidInFull ? "paid in full" : body.advancePaid ? "50% advance paid" : "not paid yet";
      await logActivity(admin.name, "Added walk-in guest", saved.reference, paid);
      return NextResponse.json(saved, { status: 201 });
    }
    if (body.type === "block") {
      const saved = await createBlock(body);
      await logActivity(admin.name, "Blocked dates", saved.reference, body.reason);
      return NextResponse.json(saved, { status: 201 });
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  } catch (error) {
    if (error instanceof BookingError) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error("Manual booking failed", error);
    return NextResponse.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}
