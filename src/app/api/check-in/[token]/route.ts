import { NextResponse } from "next/server";
import { CheckInError, submitGuestCheckIn } from "@/lib/checkin-store";
import { getStay } from "@/lib/cms";
import { amountDue, paymentOfferForBooking, payUrl, siteOrigin } from "@/lib/payments";
import { getBooking } from "@/lib/reservations";
import { rateLimit } from "@/lib/rate-limit";

type Props = { params: Promise<{ token: string }> };

// POST /api/check-in/<token> - a walk-in guest sends their check-in form from their own
// phone (the link Reception gave them). Only the guest's own fields are saved. If the stay
// isn't paid yet, the answer carries a card payment link so they can pay on their phone.
export async function POST(request: Request, { params }: Props) {
  const limited = rateLimit(request, "guest-check-in", 10, 600);
  if (limited) return limited;

  let body: { form?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const reference = await submitGuestCheckIn((await params).token, body.form);
    const booking = reference ? await getBooking(reference).catch(() => null) : null;
    if (!booking || booking.source !== "walk-in" || booking.status === "cancelled" || amountDue(booking) <= 0) return NextResponse.json({ ok: true });
    const stay = await getStay(booking.staySlug);
    const offer = paymentOfferForBooking(booking, stay?.name ?? booking.staySlug);
    return NextResponse.json({ ok: true, pay: { url: payUrl(siteOrigin(request), offer), amountCents: offer.amountCents } });
  } catch (error) {
    if (error instanceof CheckInError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Guest check-in failed", error);
    return NextResponse.json({ error: "Couldn't send the form. Please try again or ask Reception." }, { status: 500 });
  }
}
