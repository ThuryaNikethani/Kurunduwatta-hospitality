import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin-auth";
import { getStay } from "@/lib/cms";
import { getBooking } from "@/lib/reservations";
import { amountDue, paymentOfferForBooking, payUrl, siteOrigin } from "@/lib/payments";
import { logActivity } from "@/lib/staff";

// POST /api/admin/payment-link { reference } - a fresh 48-hour link the team can
// send to a guest (e.g. on WhatsApp) to pay the 50% advance by card. A walk-in
// guest's link is for everything still to pay.
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let reference: string | undefined;
  try {
    reference = (await request.json()).reference;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const booking = reference ? await getBooking(reference) : null;
  if (!booking || booking.kind !== "booking") return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  if (booking.status === "cancelled") return NextResponse.json({ error: "This booking is cancelled." }, { status: 409 });
  const walkIn = booking.source === "walk-in";
  if (walkIn ? amountDue(booking) <= 0 : booking.paymentStatus === "paid") {
    return NextResponse.json({ error: walkIn ? "This stay is already paid in full." : "The advance is already paid." }, { status: 409 });
  }
  if (booking.totalCents <= 0) return NextResponse.json({ error: "This booking has no total to pay." }, { status: 409 });

  const stay = await getStay(booking.staySlug);
  const offer = paymentOfferForBooking(booking, stay?.name ?? booking.staySlug);
  await logActivity(admin.name, "Created card payment link", booking.reference);
  return NextResponse.json({ url: payUrl(siteOrigin(request), offer), amountCents: offer.amountCents });
}
