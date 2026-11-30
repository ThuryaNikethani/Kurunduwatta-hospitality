import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { getAdmin } from "@/lib/admin-auth";
import { getFolio, getPosSettings, ordersFor, serviceRateFor } from "@/lib/folio";
import { getBooking } from "@/lib/reservations";
import { getStay } from "@/lib/cms";
import { posCatalog } from "@/lib/pos-catalog";
import { usdToLkr } from "@/lib/currency";
import { sriLankaToday } from "@/lib/booking";
import Container from "@/components/ui/Container";
import AdminNav from "@/components/admin/AdminNav";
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
        <AdminNav />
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
          catalog={catalog}
          url={url}
          qrSvg={qrSvg}
          lkrRate={live?.rate ?? null}
          serviceRate={serviceRateFor(folio, settings)}
        />
      </Container>
    </section>
  );
}
