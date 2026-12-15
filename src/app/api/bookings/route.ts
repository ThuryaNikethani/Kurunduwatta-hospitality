import { NextResponse } from "next/server";
import { BookingError, type BookingRequest } from "@/lib/booking";
import { createBooking } from "@/lib/reservations";
import { getExperiences, getExtras, getOffers, getStay } from "@/lib/cms";
import { inbox, sendEmail } from "@/lib/email";
import { bookingToGuest, bookingToHotel, type BookingEmailData } from "@/lib/email-templates";
import { site } from "@/lib/site";
import { createPaymentOffer, payUrl, siteOrigin, toCents } from "@/lib/payments";
import { spamCheckFailed, verifyTurnstile } from "@/lib/turnstile";
import { rateLimit } from "@/lib/rate-limit";
import { dayLabel, rangeLabel, validDay, validTime } from "@/lib/activity-hours";

// POST /api/bookings - creates a reservation request, emails the villa team
// and sends the guest a copy, then returns a reference.
export async function POST(request: Request) {
  const limited = rateLimit(request, "bookings", 10, 600);
  if (limited) return limited;

  let body: BookingRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!(await verifyTurnstile(body.turnstileToken, request))) {
    return NextResponse.json({ error: spamCheckFailed }, { status: 400 });
  }

  try {
    const { stayName, ...confirmation } = await createBooking(body);
    const [stay, extras, experiences, offers] = await Promise.all([
      getStay(body.staySlug),
      getExtras(),
      getExperiences(),
      getOffers(),
    ]);

    // Signed link to pay the 50% advance by card: shown straight away when the guest
    // chose card, and included in every guest email so they can pay later too.
    const offer = createPaymentOffer({
      reference: confirmation.reference,
      totalCents: toCents(confirmation.quote.total),
      guestName: `${body.guest.firstName} ${body.guest.lastName}`.trim(),
      guestEmail: body.guest.email,
      guestPhone: body.guest.phone,
      stayName: stay?.name ?? stayName,
      checkIn: body.checkIn,
      checkOut: body.checkOut,
    });

    const data: BookingEmailData = {
      reference: confirmation.reference,
      stayName: stay?.name ?? stayName,
      checkIn: body.checkIn,
      checkOut: body.checkOut,
      adults: body.adults,
      children: body.children,
      extras: extras.filter((e) => body.extraIds.includes(e.id)).map((e) => e.name),
      experiences: confirmation.quote.lines
        .filter((l) => experiences.some((e) => body.experienceSlugs.includes(e.slug) && l.label.startsWith(e.title)))
        .map((l) => {
          // with the day and time chosen, if any
          const e = experiences.find((x) => body.experienceSlugs.includes(x.slug) && l.label.startsWith(x.title));
          const t = e?.slotMinutes ? body.experienceTimes?.[e.slug] : undefined;
          return t && validDay(t.day) && validTime(t.time) ? `${l.label} (${dayLabel(t.day)}, ${rangeLabel(t.time, e!.slotMinutes!)})` : l.label;
        }),
      offer: offers.find((o) => o.slug === body.offer)?.title ?? null,
      quote: confirmation.quote,
      guest: body.guest,
      payUrl: payUrl(siteOrigin(request), offer),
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

    // Card payment chosen: hand back the offer so the guest can pay the 50% advance now.
    const payment = body.guest.payment === "deposit" ? offer : undefined;

    return NextResponse.json({ ...confirmation, payment }, { status: 201 });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Booking failed", error);
    return NextResponse.json({ error: "Something went wrong. Please try again or contact us." }, { status: 500 });
  }
}
