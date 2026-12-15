import type { Metadata } from "next";
import { getAdminI18n, getAdminT } from "@/lib/i18n/admin-server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { nightsBetween, resources, stayResources } from "@/lib/inventory";
import { bookingsBetween } from "@/lib/reservations";
import { todayIso } from "@/lib/booking";
import Container from "@/components/ui/Container";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Occupancy calendar"), robots: { index: false } };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const shiftMonth = (month: string, n: number) => {
  const d = new Date(`${month}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 7);
};

// Staff view: which rooms are taken on each night of a month.
export default async function AdminCalendarPage({ searchParams }: Props) {
  if (!(await isAdmin())) redirect("/admin/login");

  const { t, locale } = await getAdminI18n();
  const param = (await searchParams).month;
  const month = typeof param === "string" && /^\d{4}-\d{2}$/.test(param) ? param : todayIso().slice(0, 7);
  const from = `${month}-01`;
  const to = `${shiftMonth(month, 1)}-01`;
  const days = nightsBetween(from, to);
  const today = todayIso();

  // resource -> night -> bookings on that night
  const grid = new Map<string, Map<string, { reference: string; firm: boolean; block: boolean; label: string }[]>>();
  for (const b of await bookingsBetween(from, to)) {
    if (b.holdExpired) continue;
    const firm = b.status === "confirmed" || b.paymentStatus === "paid";
    const block = b.kind === "block";
    const label = block ? t("Blocked: {name}", { name: b.guestName }) : `${b.reference} ${b.guestName}${firm ? "" : ` ${t("(request)")}`}`;
    for (const night of nightsBetween(b.checkIn, b.checkOut)) {
      for (const resource of stayResources[b.staySlug] ?? []) {
        const byNight = grid.get(resource) ?? new Map();
        byNight.set(night, [...(byNight.get(night) ?? []), { reference: b.reference, firm, block, label }]);
        grid.set(resource, byNight);
      }
    }
  }

  const label = new Date(`${from}T00:00:00Z`).toLocaleDateString(locale, { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Occupancy calendar")}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">{t("Booked rooms per night. Hover a cell to see the bookings.")}</p>

        <div className="mb-6 flex items-center justify-between gap-4">
          <Link href={`/admin/calendar?month=${shiftMonth(month, -1)}`} className="border border-forest/20 px-4 py-2 text-sm hover:border-forest/50">
            ‹ {t("Previous")}
          </Link>
          <p className="font-display text-3xl">{label}</p>
          <Link href={`/admin/calendar?month=${shiftMonth(month, 1)}`} className="border border-forest/20 px-4 py-2 text-sm hover:border-forest/50">
            {t("Next")} ›
          </Link>
        </div>

        <div className="overflow-x-auto border border-forest/10 bg-cream" data-lenis-prevent>
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 min-w-48 bg-cream p-3 text-left font-medium">{t("Room")}</th>
                {days.map((d) => (
                  <th key={d} className={`min-w-9 p-1 text-center font-normal ${d === today ? "bg-leaf/30" : ""}`}>
                    <span className="block text-muted">{new Date(`${d}T00:00:00Z`).toLocaleDateString(locale, { weekday: "narrow", timeZone: "UTC" })}</span>
                    {Number(d.slice(8))}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {resources.map((r) => (
                <tr key={r.id} className="border-t border-forest/10">
                  <th className="sticky left-0 z-10 bg-cream p-3 text-left font-normal">
                    {r.label}
                    {r.units > 1 && <span className="text-muted"> ({r.units})</span>}
                  </th>
                  {days.map((d) => {
                    const items = grid.get(r.id)?.get(d) ?? [];
                    const firm = items.some((i) => i.firm);
                    const full = items.length >= r.units;
                    const blocked = items.length > 0 && items.every((i) => i.block);
                    const color =
                      items.length === 0
                        ? ""
                        : blocked
                          ? "bg-[repeating-linear-gradient(45deg,#13281b33_0_4px,transparent_4px_8px)]"
                          : firm && full
                            ? "bg-forest text-cream"
                            : firm
                              ? "bg-moss/60 text-cream"
                              : "bg-amber/40";
                    return (
                      <td
                        key={d}
                        title={items.map((i) => i.label).join(", ")}
                        className={`h-9 border-l border-forest/5 text-center ${color}`}
                      >
                        {items.length > 0 ? (r.units > 1 ? `${items.length}/${r.units}` : blocked ? "" : "●") : ""}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex flex-wrap gap-5 text-xs text-muted">
          <span className="flex items-center gap-2"><span className="h-3 w-3 bg-forest" /> {t("Confirmed or paid (full)")}</span>
          <span className="flex items-center gap-2"><span className="h-3 w-3 bg-moss/60" /> {t("Confirmed or paid (partly)")}</span>
          <span className="flex items-center gap-2"><span className="h-3 w-3 bg-amber/40" /> {t("New request (held 48h)")}</span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 bg-[repeating-linear-gradient(45deg,#13281b55_0_2px,transparent_2px_4px)]" /> {t("Blocked by staff")}
          </span>
        </div>
      </Container>
    </section>
  );
}
