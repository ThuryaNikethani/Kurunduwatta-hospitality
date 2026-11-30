import type { Metadata } from "next";
import { billForBooking, folioByToken, ordersFor } from "@/lib/folio";
import { posCatalog } from "@/lib/pos-catalog";
import { getStay } from "@/lib/cms";
import { usdToLkr } from "@/lib/currency";
import Container from "@/components/ui/Container";
import GuestOrder from "@/components/pos/GuestOrder";

// The secret link stays out of search engines and other sites' logs
export const metadata: Metadata = { title: "Order to your room", robots: { index: false, follow: false }, referrer: "no-referrer" };

type Props = { params: Promise<{ token: string }> };

// A staying guest orders food, drinks, activities and services with the QR code Reception
// gave them. Orders go on their room bill once staff accept them; the bill is paid at check-out.
export default async function GuestOrderPage({ params }: Props) {
  const token = (await params).token;
  const found = await folioByToken(token);

  if (!found) {
    return (
      <section className="min-h-svh bg-mist pt-32 pb-24">
        <Container>
          <div className="mx-auto max-w-xl border border-forest/10 bg-cream p-10 text-center">
            <p className="eyebrow">Order to your room</p>
            <p className="mt-3 font-display text-4xl">This link can no longer be used</p>
            <p className="mt-4 text-muted">Your stay has ended, or the link is not right. Please ask Reception for help.</p>
          </div>
        </Container>
      </section>
    );
  }

  const { booking } = found;
  const [catalog, orders, stay, live] = await Promise.all([posCatalog(), ordersFor(booking.reference), getStay(booking.staySlug), usdToLkr()]);
  const bill = await billForBooking(booking, orders, found.folio);

  return (
    <section className="min-h-svh bg-mist pt-28 pb-40">
      <Container>
        <GuestOrder
          token={token}
          firstName={booking.guestName.trim().split(/\s+/)[0] ?? ""}
          stayName={stay?.name ?? booking.staySlug}
          checkOut={booking.checkOut}
          catalog={catalog}
          initialOrders={orders.map((o) => ({ id: o.id, status: o.status, lines: o.lines, totalCents: o.totalCents, note: o.note, createdAt: o.createdAt, cancelReason: o.cancelReason }))}
          initialBill={bill}
          lkrRate={live?.rate ?? null}
        />
      </Container>
    </section>
  );
}
