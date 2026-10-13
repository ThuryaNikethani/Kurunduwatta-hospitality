import { NextResponse } from "next/server";
import { BookingError, type BookingRequest } from "@/lib/booking";
import { createBooking } from "@/lib/reservations";
import { getExperiences, getExtras, getOffers, getStay } from "@/lib/cms";
import { inbox, sendEmail } from "@/lib/email";
import { bookingToGuest, bookingToHotel, type BookingEmailData } from "@/lib/email-templates";
import { site } from "@/lib/site";
import { createPaymentOffer, toCents } from "@/lib/payments";

// POST /api/bookings - creates a reservation request, emails the villa team
// and sends the guest a copy, then returns a reference.
export async function POST(request: Request) {
  let body: BookingRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const { stayName, ...confirmation } = await createBooking(body);
    const [stay, extras, experiences, offers] = await Promise.all([
      getStay(body.staySlug),
      getExtras(),
      getExperiences(),
      getOffers(),
    ]);

    const data: BookingEmailData = {
      reference: confirmation.reference,
      stayName: stay?.name ?? stayName,
      checkIn: body.checkIn,
      checkOut: body.checkOut,
      adults: body.adults,
      children: body.children,
      extras: extras.filter((e) => body.extraIds.includes(e.id)).map((e) => e.name),
      experiences: experiences.filter((e) => body.experienceSlugs.includes(e.slug)).map((e) => e.title),
      offer: offers.find((o) => o.slug === body.offer)?.title ?? null,
      quote: confirmation.quote,
      guest: body.guest,
    };

    // The villa must receive the request - if that email fails, tell the guest.
    try {
      await sendEmail({ to: inbox.bookings(), ...bookingToHotel(data) });
    } catch (error) {
      console.error("Booking email to villa failed", error);
      return NextResponse.json(
        { error: `We couldn't send your request. Please call or WhatsApp us on ${site.phone}.` },
        { status: 502 },
      );
    }

    // The guest's copy is a courtesy - don't fail the booking if it bounces.
    await sendEmail({ to: body.guest.email, ...bookingToGuest(data) }).catch((error) =>
      console.error("Booking copy to guest failed", error),
    );

    // Card payment chosen: hand back a signed offer so the guest can pay the 50% advance now.
    const payment =
      body.guest.payment === "deposit"
        ? createPaymentOffer({
            reference: confirmation.reference,
            totalCents: toCents(confirmation.quote.total),
            guestName: `${body.guest.firstName} ${body.guest.lastName}`.trim(),
            guestEmail: body.guest.email,
            guestPhone: body.guest.phone,
            stayName: data.stayName,
            checkIn: body.checkIn,
            checkOut: body.checkOut,
          })
        : undefined;

    return NextResponse.json({ ...confirmation, payment }, { status: 201 });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Booking failed", error);
    return NextResponse.json({ error: "Something went wrong. Please try again or contact us." }, { status: 500 });
  }
}
