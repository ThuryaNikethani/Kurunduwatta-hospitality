import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { getAdmin } from "@/lib/admin-auth";
import { getFolio, getPosSettings, ordersFor, serviceRateFor } from "@/lib/folio";
import { getBooking } from "@/lib/reservations";
import { getStay } from "@/lib/cms";
import { posCatalog } from "@/lib/pos-catalog";
import { forMealPlan } from "@/lib/pos";
import { usdToLkr } from "@/lib/currency";
import { sriLankaToday } from "@/lib/booking";
import { checkInsForBookings } from "@/lib/checkin-store";
import { mealPlanLabels } from "@/lib/pricing";
import { sourceLabels } from "@/lib/reports";
import { formatDate } from "@/components/booking/format";
import Container from "@/components/ui/Container";
import FolioDesk from "@/components/pos/FolioDesk";

export const metadata: Metadata = { title: "Guest bill", robots: { index: false } };

type Props = { params: Promise<{ reference: string }> };

// Staff: one guest's room bill - their QR code for ordering, orders at the cashier, the bill
// in USD or LKR, and check-out.
export default async function FolioPage({ params }: Props) {
  if (!(await getAdmin())) redirect("/admin/login");
  const reference = decodeURIComponent((await params).reference);
  const booking = await getBooking(reference);
  if (!booking || booking.kind !== "booking") notFound();
  const [folio, orders, stay, catalog, live, settings] = await Promise.all([
    getFolio(reference),
    ordersFor(reference),
    getStay(booking.staySlug),
    posCatalog(),
    usdToLkr(),
    getPosSettings(),
  ]);
  const checkInId = (await checkInsForBookings([reference])).get(reference) ?? null;

  // The guest's ordering link on the address staff are using now
  let url: string | null = null;
  let qrSvg: string | null = null;
  if (folio && !folio.closedAt) {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
    url = `${proto}://${host}/order/${folio.token}`;
    qrSvg = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
  }
  const today = sriLankaToday();
  const staying = booking.status !== "cancelled" && (booking.status === "confirmed" || booking.paymentStatus === "paid") && booking.checkIn <= today && booking.checkOut >= today;

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">Bill · {booking.guestName}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          {stay?.name ?? booking.staySlug} · {booking.reference}
        </p>
        <GuestDetails
          rows={[
            ["Reference", booking.reference],
            ["Stay", `${formatDate(booking.checkIn)} → ${formatDate(booking.checkOut)}`],
            ["Guests", `${booking.adults} adult${booking.adults === 1 ? "" : "s"}${booking.children ? `, ${booking.children} child${booking.children === 1 ? "" : "ren"}` : ""}`],
            ["Meal plan", mealPlanLabels[booking.mealPlan] ?? booking.mealPlan],
            ["Phone", booking.guestPhone],
            ["Email", booking.guestEmail],
            ["Country", booking.guestCountry],
            ["Booked by", sourceLabels[booking.source] ?? booking.source],
            ["Booking", `${booking.status === "confirmed" ? "Confirmed" : booking.status === "cancelled" ? "Cancelled" : "Pending"} · room ${booking.paymentStatus === "paid" ? (booking.advanceCents >= booking.totalCents ? "paid in full" : "advance paid") : "not paid yet"}`],
            ["Extras booked", booking.extras.join(", ")],
            ["Activities booked", booking.experiences.join(", ")],
            ["Arrival time", booking.arrivalTime],
            ["Guest's requests", booking.requests],
            ["Staff notes", booking.adminNotes],
          ]}
          checkInId={checkInId}
          walkIn={booking.source === "walk-in"}
        />
        <FolioDesk
          booking={{
            reference: booking.reference,
            guestName: booking.guestName,
            guestEmail: booking.guestEmail,
            guestPhone: booking.guestPhone,
            checkIn: booking.checkIn,
            checkOut: booking.checkOut,
            totalCents: booking.totalCents,
            advanceCents: booking.advanceCents,
            paymentStatus: booking.paymentStatus,
            status: booking.status,
          }}
          stayName={stay?.name ?? booking.staySlug}
          staying={staying}
          folio={folio}
          orders={orders}
          catalog={forMealPlan(catalog, booking.mealPlan)}
          url={url}
          qrSvg={qrSvg}
          lkrRate={live?.rate ?? null}
          serviceRate={serviceRateFor(folio, settings)}
        />
      </Container>
    </section>
  );
}

// Everything about the guest's booking at the top of their bill page
function GuestDetails({ rows, checkInId, walkIn }: { rows: [string, string][]; checkInId: number | null; walkIn: boolean }) {
  return (
    <section className="mb-8 border border-forest/10 bg-cream p-6 print:hidden">
      <h2 className="font-display text-3xl">Guest details</h2>
      <dl className="mt-4 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
        {rows
          .filter(([, v]) => v)
          .map(([label, value]) => (
            <div key={label} className="flex gap-3">
              <dt className="w-36 shrink-0 text-muted">{label}</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
      </dl>
      <div className="mt-4 flex flex-wrap gap-4 text-sm">
        {checkInId ? (
          <Link href={`/admin/check-in/${checkInId}`} className="text-leaf-deep underline">
            Check-in form ✓
          </Link>
        ) : walkIn ? (
          <span className="text-muted">No check-in form yet</span>
        ) : null}
        <Link href="/admin/bookings?view=all" className="text-leaf-deep underline">
          All bookings
        </Link>
      </div>
    </section>
  );
}
