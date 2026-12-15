import type { Metadata } from "next";
import { getAdminI18n, getAdminT } from "@/lib/i18n/admin-server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { findGuests, inHouseGuests, type GuestMatch } from "@/lib/folio";
import { sriLankaToday } from "@/lib/booking";
import { money } from "@/lib/pos";
import { formatDate } from "@/components/booking/format";
import Container from "@/components/ui/Container";
import GuestFinder from "@/components/pos/GuestFinder";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Guests staying now"), robots: { index: false } };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const whenLabels: Record<GuestMatch["when"], { label: string; className: string }> = {
  staying: { label: "Staying now", className: "bg-leaf/25 text-leaf-deep" },
  upcoming: { label: "Coming", className: "bg-amber/25 text-amber-deep" },
  past: { label: "Left", className: "bg-forest/10 text-forest" },
  cancelled: { label: "Cancelled", className: "bg-forest/5 text-muted" },
};
const th = "px-4 py-3";
const openLink = "border border-forest bg-forest px-3 py-2 text-[11px] uppercase tracking-[0.15em] text-cream hover:bg-moss";

// Staff: every guest staying now (and leaving today) with their room bill so far, and a search
// for any guest - by name, reference, phone, email or room, or by scanning their QR code.
export default async function InHousePage({ searchParams }: Props) {
  if (!(await getAdmin())) redirect("/admin/login");
  const q = typeof (await searchParams).q === "string" ? ((await searchParams).q as string).trim() : "";
  const today = sriLankaToday();
  const { t, locale } = await getAdminI18n();
  const [guests, matches] = await Promise.all([q ? Promise.resolve([]) : inHouseGuests(), q ? findGuests(q) : Promise.resolve([])]);

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Guests staying now")}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          {t("Open a guest's bill to give them their QR code for ordering, add orders at the cashier, and check them out.")}
        </p>
        <GuestFinder key={q} initial={q} />

        {q ? (
          <>
            <p className="mb-3 text-sm text-muted">
              {matches.length
                ? t(matches.length === 1 ? "{count} guest found for “{q}”" : "{count} guests found for “{q}”", { count: matches.length, q })
                : t("Nobody found for “{q}”. Try part of the name, the phone number or the booking reference.", { q })}
              {" · "}
              <Link href="/admin/pos/guests" className="text-leaf-deep underline">
                {t("Back to guests staying now")}
              </Link>
            </p>
            {matches.length > 0 && (
              <div className="overflow-x-auto border border-forest/10 bg-cream">
                <table className="w-full min-w-[760px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-forest/15 text-left text-[11px] uppercase tracking-[0.12em] text-muted">
                      <th className={th}>{t("Guest")}</th>
                      <th className={th}>{t("Room / villa")}</th>
                      <th className={th}>{t("Stay")}</th>
                      <th className={th}>{t("Contact")}</th>
                      <th className={th} />
                    </tr>
                  </thead>
                  <tbody>
                    {matches.map((m) => (
                      <tr key={m.booking.reference} className="border-b border-forest/10 align-top">
                        <td className={th}>
                          <span className="font-medium">{m.booking.guestName}</span>
                          <span className="block text-xs text-muted">{m.booking.reference}</span>
                          <span className={`mt-1 inline-block px-1.5 py-0.5 text-xs ${whenLabels[m.when].className}`}>{t(whenLabels[m.when].label)}</span>
                        </td>
                        <td className={th}>{m.stayName}</td>
                        <td className={th}>
                          {formatDate(m.booking.checkIn, locale)} → {formatDate(m.booking.checkOut, locale)}
                        </td>
                        <td className={th}>
                          {m.booking.guestPhone && <span className="block">{m.booking.guestPhone}</span>}
                          {m.booking.guestEmail && <span className="block text-xs text-muted">{m.booking.guestEmail}</span>}
                        </td>
                        <td className={`${th} text-right`}>
                          <Link href={`/admin/pos/${m.booking.reference}`} className={openLink}>
                            {m.when === "staying" ? t("Open bill") : t("Details")}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : guests.length === 0 ? (
          <p className="border border-forest/10 bg-cream p-8 text-muted">
            {t("Nobody is staying tonight. Guests appear here from their check-in day once their booking is confirmed.")}
          </p>
        ) : (
          <div className="overflow-x-auto border border-forest/10 bg-cream">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-forest/15 text-left text-[11px] uppercase tracking-[0.12em] text-muted">
                  <th className={th}>{t("Room / villa")}</th>
                  <th className={th}>{t("Guest")}</th>
                  <th className={th}>{t("Stay")}</th>
                  <th className={th}>{t("QR code")}</th>
                  <th className={`${th} text-right`}>{t("Bill so far")}</th>
                  <th className={th} />
                </tr>
              </thead>
              <tbody>
                {guests.map((g) => (
                  <tr key={g.booking.reference} className="border-b border-forest/10 align-top">
                    <td className={`${th} font-medium`}>{g.stayName}</td>
                    <td className={th}>
                      {g.booking.guestName}
                      <span className="block text-xs text-muted">{g.booking.reference}</span>
                    </td>
                    <td className={th}>
                      {formatDate(g.booking.checkIn, locale)} → {formatDate(g.booking.checkOut, locale)}
                      {g.booking.checkOut === today && <span className="ml-2 bg-amber/25 px-1.5 py-0.5 text-xs text-amber-deep">{t("Leaving today")}</span>}
                    </td>
                    <td className={th}>
                      {g.folio ? t("Given") : <span className="text-muted">{t("Not yet")}</span>}
                      {g.waiting > 0 && <span className="ml-2 bg-amber/25 px-1.5 py-0.5 text-xs text-amber-deep">{t("{count} waiting", { count: g.waiting })}</span>}
                    </td>
                    <td className={`${th} text-right tabular-nums`}>{money(g.bill.dueCents)}</td>
                    <td className={`${th} text-right`}>
                      <Link href={`/admin/pos/${g.booking.reference}`} className={openLink}>
                        {t("Open bill")}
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
