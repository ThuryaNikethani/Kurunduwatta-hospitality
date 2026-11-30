import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { inHouseGuests } from "@/lib/folio";
import { sriLankaToday } from "@/lib/booking";
import { money } from "@/lib/pos";
import { formatDate } from "@/components/booking/format";
import Container from "@/components/ui/Container";
import AdminNav from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: "Guests staying now", robots: { index: false } };

// Staff: every guest staying now (and leaving today), with their room bill so far.
export default async function InHousePage() {
  if (!(await getAdmin())) redirect("/admin/login");
  const guests = await inHouseGuests();
  const today = sriLankaToday();

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">Guests staying now</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          Open a guest&apos;s bill to give them their QR code for ordering, add orders at the cashier, and check them out.
        </p>
        <AdminNav />
        {guests.length === 0 ? (
          <p className="border border-forest/10 bg-cream p-8 text-muted">
            Nobody is staying tonight. Guests appear here from their check-in day once their booking is confirmed.
          </p>
        ) : (
          <div className="overflow-x-auto border border-forest/10 bg-cream">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-forest/15 text-left text-[11px] uppercase tracking-[0.12em] text-muted">
                  <th className="px-4 py-3">Room / villa</th>
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Stay</th>
                  <th className="px-4 py-3">QR code</th>
                  <th className="px-4 py-3 text-right">Bill so far</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {guests.map((g) => (
                  <tr key={g.booking.reference} className="border-b border-forest/10 align-top">
                    <td className="px-4 py-3 font-medium">{g.stayName}</td>
                    <td className="px-4 py-3">
                      {g.booking.guestName}
                      <span className="block text-xs text-muted">{g.booking.reference}</span>
                    </td>
                    <td className="px-4 py-3">
                      {formatDate(g.booking.checkIn)} → {formatDate(g.booking.checkOut)}
                      {g.booking.checkOut === today && <span className="ml-2 bg-amber/25 px-1.5 py-0.5 text-xs text-amber-deep">Leaving today</span>}
                    </td>
                    <td className="px-4 py-3">
                      {g.folio ? "Given" : <span className="text-muted">Not yet</span>}
                      {g.waiting > 0 && <span className="ml-2 bg-amber/25 px-1.5 py-0.5 text-xs text-amber-deep">{g.waiting} waiting</span>}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{money(g.bill.dueCents)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/admin/pos/${g.booking.reference}`} className="border border-forest bg-forest px-3 py-2 text-[11px] uppercase tracking-[0.15em] text-cream hover:bg-moss">
                        Open bill
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Container>
    </section>
  );
}
