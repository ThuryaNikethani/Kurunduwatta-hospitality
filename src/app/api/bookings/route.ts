import { withOptions } from "@/lib/experience-options";
import { itemName } from "@/lib/i18n/pos-names";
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
import { requestLanguage, siteI18nFor } from "@/lib/i18n/site-dictionaries";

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
    // The guest's website language: kept with the booking for their later emails
    const language = requestLanguage(request);
    const i = await siteI18nFor(language);
    const { stayName, ...confirmation } = await createBooking(body, language);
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

    // An activity line in the guest's language: "Kayaking × 2 kayaks" -> the title and count translated
    const guestLine = (label: string, title: string) =>
      itemName(title, i.t) +
      label
        .slice(title.length)
        .replace("(free with Full Board)", `(${i.t("free with Full Board")})`)
        .replace(/× (\d+) ([a-z]+)$/, (_, n, word) => `× ${i.t(`{n} ${word}`, { n })}`);
    // each activity as its chosen price option ("Swan Boat (30 min)", 30 minutes)
    const chosen = withOptions(experiences.filter((x) => body.experienceSlugs.includes(x.slug)), body.experienceOptions);
    const chosenLines = confirmation.quote.lines.flatMap((l) => {
      const e = chosen.find((x) => l.label.startsWith(x.title));
      return e ? [{ label: l.label, e }] : [];
    });
    // with the day and time chosen, if any
    const timeOf = (e: (typeof experiences)[number], locale: string) => {
      const t = e.slotMinutes ? body.experienceTimes?.[e.slug] : undefined;
      return t && validDay(t.day) && validTime(t.time) ? ` (${dayLabel(t.day, locale)}, ${rangeLabel(t.time, e.slotMinutes!)})` : "";
    };

    const data: BookingEmailData = {
      reference: confirmation.reference,
      stayName: stay?.name ?? stayName,
      checkIn: body.checkIn,
      checkOut: body.checkOut,
      adults: body.adults,
      children: body.children,
      extras: extras.filter((e) => body.extraIds.includes(e.id)).map((e) => e.name),
      experiences: chosenLines.map(({ label, e }) => `${label}${timeOf(e, "en-GB")}`),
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
    const guestData: BookingEmailData = {
      ...data,
      stayName: i.messageT(data.stayName),
      extras: extras.filter((e) => body.extraIds.includes(e.id)).map((e) => i.messageT(e.name)),
      experiences: chosenLines.map(({ label, e }) => `${guestLine(label, e.title)}${timeOf(e, i.locale)}`),
      offer: data.offer && i.messageT(data.offer),
    };
    await sendEmail({ to: body.guest.email, ...bookingToGuest(guestData, i) }).catch((error) =>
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
