import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin-auth";
import { BookingError } from "@/lib/booking";
import { getStay } from "@/lib/cms";
import { sendEmail } from "@/lib/email";
import { bookingCancelledToGuest, bookingConfirmedToGuest } from "@/lib/email-templates";
import { paymentOfferForBooking, payUrl, siteOrigin } from "@/lib/payments";
import { getBooking, updateBooking, type AdminAction } from "@/lib/reservations";
import { siteI18nFor } from "@/lib/i18n/site-dictionaries";
import { logActivity } from "@/lib/staff";

const actions: AdminAction[] = ["confirm", "cancel", "mark-paid", "reopen"];
const actionLabels: Record<AdminAction, string> = { confirm: "Confirmed", cancel: "Cancelled", "mark-paid": "Marked advance paid", reopen: "Reopened" };

// POST /api/admin/bookings { reference, action, notes?, notifyGuest? } - staff actions on a booking.
// Confirming or cancelling also emails the guest, unless notifyGuest is false.
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let body: { reference?: string; action?: AdminAction; notes?: string; notifyGuest?: boolean };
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
    await logActivity(admin.name, actionLabels[body.action], body.reference, body.notes ?? "");
  } catch (error) {
    if (error instanceof BookingError) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error("Admin update failed", error);
    return NextResponse.json({ error: "Couldn't update the booking." }, { status: 500 });
  }

  // The booking is updated either way; an email problem is only reported back to staff.
  let emailed: string | null = null;
  let emailError: string | null = null;
  if ((body.action === "confirm" || body.action === "cancel") && body.notifyGuest !== false) {
    try {
      const b = await getBooking(body.reference);
      if (b && b.kind === "booking" && b.guestEmail) {
        const stayName = (await getStay(b.staySlug))?.name ?? b.staySlug;
        const data = {
          reference: b.reference,
          guestName: b.guestName,
          stayName,
          checkIn: b.checkIn,
          checkOut: b.checkOut,
          adults: b.adults,
          children: b.children,
          mealPlan: b.mealPlan,
          totalCents: b.totalCents,
          advanceCents: b.advanceCents,
          advancePaid: b.paymentStatus === "paid",
          payUrl:
            b.paymentStatus === "unpaid" && b.totalCents > 0
              ? payUrl(siteOrigin(request), paymentOfferForBooking(b, stayName))
              : undefined,
        };
        const i = await siteI18nFor(b.language); // the language the guest booked in
        const message = body.action === "confirm" ? bookingConfirmedToGuest(data, i) : bookingCancelledToGuest(data, i);
        await sendEmail({ to: b.guestEmail, ...message });
        emailed = b.guestEmail;
      }
    } catch (error) {
      console.error("Status email to guest failed", error);
      emailError = "Saved, but the email to the guest couldn't be sent. Please contact them directly.";
    }
  }

  return NextResponse.json({ ok: true, emailed, emailError });
}
