import { NextResponse } from "next/server";
import { BookingError, createBooking, type BookingRequest } from "@/lib/booking";

// POST /api/bookings - creates a reservation request and returns a reference.
export async function POST(request: Request) {
  let body: BookingRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const confirmation = await createBooking(body);
    return NextResponse.json(confirmation, { status: 201 });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Booking failed", error);
    return NextResponse.json({ error: "Something went wrong. Please try again or contact us." }, { status: 500 });
  }
}
