import { NextResponse, after } from "next/server";
import { BookingError, todayIso } from "@/lib/booking";
import { getStay } from "@/lib/cms";
import { inbox, sendEmail } from "@/lib/email";
import { guestDetailsToHotel } from "@/lib/email-templates";
import { bookingForToken, findGuestBooking, guestToken } from "@/lib/guest-booking";
import { rateLimit } from "@/lib/rate-limit";
import { updateGuestDetails } from "@/lib/reservations";
import { spamCheckFailed, verifyTurnstile } from "@/lib/turnstile";

// POST /api/my-booking
//   { action: "find", reference, email }               - opens the booking if both match
//   { action: "update", token, arrivalTime, requests } - guest changes their arrival details
// Both the reference and the email must match, and the same message is shown for a wrong
// reference or a wrong email, so references can't be checked one by one.
export async function POST(request: Request) {
  let body: { action?: string; reference?: string; email?: string; token?: string; arrivalTime?: string; requests?: string; turnstileToken?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (body.action === "find") {
    const limited = rateLimit(request, "my-booking", 10, 900);
    if (limited) return limited;
    if (!(await verifyTurnstile(body.turnstileToken, request))) {
      return NextResponse.json({ error: spamCheckFailed }, { status: 400 });
    }
    const booking = await findGuestBooking(String(body.reference ?? ""), String(body.email ?? ""));
    if (!booking) {
      await new Promise((resolve) => setTimeout(resolve, 400)); // slow down guessing
      return NextResponse.json({ error: "We couldn't find a booking with that reference and email. Please check both and try again." }, { status: 404 });
    }
    return NextResponse.json({ token: guestToken(booking) });
  }

  if (body.action === "update") {
    const limited = rateLimit(request, "my-booking-update", 20, 900);
    if (limited) return limited;
    const booking = await bookingForToken(body.token);
    if (!booking) return NextResponse.json({ error: "Your session has expired. Please find your booking again." }, { status: 401 });
    if (booking.status === "cancelled") return NextResponse.json({ error: "This booking was cancelled." }, { status: 409 });
    if (booking.checkIn < todayIso()) return NextResponse.json({ error: "This stay has already started. Please contact us for changes." }, { status: 409 });

    const arrivalTime = String(body.arrivalTime ?? "");
    const requests = String(body.requests ?? "");
    try {
      await updateGuestDetails(booking.reference, arrivalTime, requests);
    } catch (error) {
      if (error instanceof BookingError) return NextResponse.json({ error: error.message }, { status: 400 });
      throw error;
    }
    // Let the villa know, after answering the guest.
    after(async () => {
      try {
        const stay = await getStay(booking.staySlug);
        await sendEmail({
          to: inbox.bookings(),
          ...guestDetailsToHotel({
            reference: booking.reference,
            guestName: booking.guestName,
            guestEmail: booking.guestEmail,
            stayName: stay?.name ?? booking.staySlug,
            checkIn: booking.checkIn,
            arrivalTime,
            requests: requests.trim(),
          }),
        });
      } catch (error) {
        console.error("Arrival details email failed", error);
      }
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid request." }, { status: 400 });
}
