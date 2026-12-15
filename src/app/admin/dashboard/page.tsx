import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { sriLankaToday } from "@/lib/booking";
import { listBookings } from "@/lib/reservations";
import {
  TOTAL_ROOMS,
  dailyReport,
  monthLabel,
  monthShort,
  revenueReport,
} from "@/lib/reports";
import { boardOrders } from "@/lib/folio";
import { countPendingReviews } from "@/lib/review-store";
import { recentActivity } from "@/lib/staff";
import { formatDate, weekdayLabel } from "@/components/booking/format";
import { getAdminI18n, getAdminT } from "@/lib/i18n/admin-server";
import type { T } from "@/lib/i18n/translate";
import Container from "@/components/ui/Container";
import {
  ColumnChart,
  Meter,
  pct,
  usd,
} from "@/components/admin/reports/charts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Dashboard"), robots: { index: false } };
}

const hello = (t: T) => {
  const hour = Number(
    new Date().toLocaleString("en-GB", {
      timeZone: "Asia/Colombo",
      hour: "2-digit",
      hour12: false,
    }),
  );
  return hour < 12
    ? t("Good morning")
    : hour < 17
      ? t("Good afternoon")
      : t("Good evening");
};
const when = (iso: string, locale: string) =>
  new Date(iso).toLocaleString(locale, {
    timeZone: "Asia/Colombo",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

function Icon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

// A headline number that opens the page behind it
function Tile({
  href,
  label,
  value,
  sub,
  icon,
  alert,
  t,
}: {
  href: string;
  label: string;
  value: string | number;
  sub: string;
  icon: string;
  alert?: boolean;
  t: T;
}) {
  return (
    <Link
      href={href}
      className="group block border border-forest/10 bg-cream p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={`grid h-10 w-10 place-items-center rounded-xl ${alert ? "bg-amber text-forest" : "bg-leaf/30 text-forest"}`}
        >
          <Icon d={icon} />
        </span>
        {alert && (
          <span className="rounded-full bg-amber/25 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-deep">
            {t("Needs action")}
          </span>
        )}
      </div>
      <p className="mt-4 text-3xl font-semibold leading-none tabular-nums">{value}</p>
      <p className="mt-2 text-sm font-medium">{label}</p>
      <p className="mt-0.5 text-xs text-muted">{sub}</p>
    </Link>
  );
}

function Panel({
  title,
  href,
  linkLabel,
  children,
  t,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
  t: T;
}) {
  return (
    <div className="border border-forest/10 bg-cream p-6">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-2xl">{title}</h2>
        {href && (
          <Link
            href={href}
            className="text-xs font-medium text-leaf-deep hover:underline"
          >
            {linkLabel ?? t("Open")} →
          </Link>
        )}
      </div>
      {children}
    </div>
  );
}

// The first page after signing in: today at a glance, what needs doing, and this month.
export default async function DashboardPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const { t, messageT, locale } = await getAdminI18n();
  const nights = (n: number) => (n === 1 ? t("1 night") : t("{count} nights", { count: n }));
  const guests = (n: number) => (n === 1 ? t("1 guest") : t("{count} guests", { count: n }));

  const today = sriLankaToday();
  const month = today.slice(0, 7);
  const [day, rev, upcoming, orders, reviewsWaiting, activity] =
    await Promise.all([
      dailyReport(today),
      revenueReport(month),
      listBookings("upcoming"),
      boardOrders(),
      countPendingReviews(),
      admin.role === "owner" && !admin.shared ? recentActivity(8) : null,
    ]);
  const newRequests = upcoming.filter(
    (b) => b.kind === "booking" && b.status === "pending" && !b.holdExpired,
  ).length;
  const ordersWaiting = orders.filter((o) => o.status === "new").length;
  const firstName = admin.shared ? "" : `, ${admin.name.split(" ")[0]}`;

  const quick = [
    {
      href: "/admin/walk-in",
      label: t("Walk-in guest"),
      icon: "M12 5v14M5 12h14",
    },
    {
      href: "/admin/new",
      label: t("Add booking / block"),
      icon: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
    },
    {
      href: "/admin/pos/guests",
      label: t("Find a guest"),
      icon: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35",
    },
    {
      href: "/admin/calendar",
      label: t("Occupancy calendar"),
      icon: "M3 3h18v18H3zM3 9h18M9 21V9",
    },
    {
      href: "/admin/reports/today",
      label: t("Today's report"),
      icon: "M3 3v18h18M7 16v-4M12 16V8M17 16v-7",
    },
  ];

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        {/* Welcome */}
        <div className="leaf-pattern theme-dark relative overflow-hidden rounded-3xl p-8 text-cream md:p-10">
          <p className="eyebrow">{formatDate(today, locale)}</p>
          <h1 className="mt-3 font-display text-4xl md:text-5xl">
            {hello(t)}
            {firstName}
          </h1>
          <p className="mt-2 max-w-xl text-cream/75">
            {t("{used} of {total} rooms in use tonight", { used: day.roomsTonight, total: TOTAL_ROOMS })} ·{" "}
            {t("{count} arriving", { count: day.arrivals.length })} · {t("{count} leaving today", { count: day.departures.length })}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {quick.map((q) => (
              <Link
                key={q.href}
                href={q.href}
                className="inline-flex items-center gap-2 rounded-full bg-cream/10 px-4 py-2 text-sm text-cream backdrop-blur transition-colors hover:bg-cream hover:text-forest"
              >
                <Icon d={q.icon} />
                {q.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Today at a glance */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
          <Tile
            href="/admin/pos/guests"
            label={t("Staying tonight")}
            value={day.staying.length}
            sub={guests(day.guestsTonight)}
            t={t}
            icon="M3 21V8l9-5 9 5v13M9 21v-6h6v6"
          />
          <Tile
            href="/admin/reports/today"
            label={t("Arriving today")}
            value={day.arrivals.length}
            sub={t("Check-ins")}
            t={t}
            icon="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"
          />
          <Tile
            href="/admin/reports/today"
            label={t("Leaving today")}
            value={day.departures.length}
            sub={
              day.dueAtDeparture
                ? t("{amount} to collect", { amount: usd(day.dueAtDeparture) })
                : t("Nothing to collect")
            }
            t={t}
            icon="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"
          />
          <Tile
            href="/admin/bookings"
            label={t("New booking requests")}
            value={newRequests}
            sub={t("Waiting for confirmation")}
            t={t}
            icon="M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"
            alert={newRequests > 0}
          />
          <Tile
            href="/admin/pos"
            label={t("Guest orders waiting")}
            value={ordersWaiting}
            sub={t("To accept")}
            t={t}
            icon="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0"
            alert={ordersWaiting > 0}
          />
          <Tile
            href="/admin/reviews"
            label={t("Reviews waiting")}
            value={reviewsWaiting}
            sub={t("To approve")}
            t={t}
            icon="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"
            alert={reviewsWaiting > 0}
          />
        </div>

        {/* This month */}
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Panel
              title={t("Revenue · {month}", { month: monthLabel(month, false, locale) })}
              href="/admin/reports/revenue"
              linkLabel={t("Full report")}
              t={t}
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.15em] text-muted">
                    {t("Revenue")}
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">
                    {usd(rev.revenue)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.15em] text-muted">
                    {t("Paid")}
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">{usd(rev.paid)}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.15em] text-muted">
                    {t("Still to pay")}
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">{usd(rev.due)}</p>
                </div>
              </div>
              <div className="mt-6">
                <ColumnChart
                  title={t("Revenue, last 12 months (USD)")}
                  data={rev.trend.map((m) => ({
                    label: monthShort(m.month, locale),
                    value: Math.round(m.revenue / 100),
                    tip: `${monthLabel(m.month, false, locale)}: ${usd(m.revenue)}`,
                  }))}
                  highlight={11}
                />
              </div>
            </Panel>
          </div>
          <Panel title={t("Rooms")} href="/admin/calendar" linkLabel={t("Calendar")} t={t}>
            <div className="space-y-5">
              <Meter
                label={t("Occupancy this month")}
                value={rev.occupancy}
                max={1}
                display={pct(rev.occupancy)}
              />
              <Meter
                label={t("Rooms in use tonight")}
                value={day.roomsTonight}
                max={TOTAL_ROOMS}
                display={`${day.roomsTonight} / ${TOTAL_ROOMS}`}
              />
            </div>
            <p className="mt-6 mb-2 text-xs uppercase tracking-[0.15em] text-muted">
              {t("Next 7 nights")}
            </p>
            <div className="flex h-36 items-end gap-2" role="img" aria-label={t("Rooms in use, next 7 nights")}>
              {day.nextWeek.map((n) => (
                <div
                  key={n.night}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                  title={`${formatDate(n.night, locale)}: ${t("{used} of {total} rooms", { used: n.used, total: TOTAL_ROOMS })}`}
                >
                  <span className="text-xs font-semibold tabular-nums">{n.used}</span>
                  <div className="flex min-h-0 w-full flex-1 flex-col justify-end rounded-t-md bg-[#d3ead9]">
                    <div className="w-full rounded-t-md bg-[#1f8a4c]" style={{ height: `${(n.used / TOTAL_ROOMS) * 100}%` }} />
                  </div>
                  <span className="text-[11px] text-muted">{weekdayLabel(n.night, locale)}</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        {/* Today's guests and recent work */}
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <Panel
            title={t("Arriving today")}
            href="/admin/reports/today"
            linkLabel={t("Today's report")}
            t={t}
          >
            {day.arrivals.length === 0 ? (
              <p className="text-sm text-muted">{t("No arrivals today.")}</p>
            ) : (
              <ul className="divide-y divide-forest/10">
                {day.arrivals.map((a) => (
                  <li key={a.booking.reference} className="py-3">
                    <Link
                      href={`/admin/pos/${a.booking.reference}`}
                      className="font-medium hover:underline"
                    >
                      {a.booking.guestName}
                    </Link>
                    <p className="text-xs text-muted">
                      {a.stayName} · {nights(a.nights)} · {guests(a.guests)}
                      {a.due > 0 ? ` · ${t("{amount} to pay", { amount: usd(a.due) })}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel
            title={t("Leaving today")}
            href="/admin/pos/guests"
            linkLabel={t("Guests staying")}
            t={t}
          >
            {day.departures.length === 0 ? (
              <p className="text-sm text-muted">{t("No departures today.")}</p>
            ) : (
              <ul className="divide-y divide-forest/10">
                {day.departures.map((d) => (
                  <li key={d.booking.reference} className="py-3">
                    <Link
                      href={`/admin/pos/${d.booking.reference}`}
                      className="font-medium hover:underline"
                    >
                      {d.booking.guestName}
                    </Link>
                    <p className="text-xs text-muted">
                      {d.stayName}
                      {d.due > 0 ? ` · ${t("{amount} to collect", { amount: usd(d.due) })}` : ` · ${t("Paid")}`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          {activity === null ? (
            <Panel
              title={t("Staying tonight")}
              href="/admin/pos/guests"
              linkLabel={t("Guests staying")}
              t={t}
            >
              {day.staying.length === 0 ? (
                <p className="text-sm text-muted">{t("No one staying tonight.")}</p>
              ) : (
                <ul className="divide-y divide-forest/10">
                  {day.staying.map((s) => (
                    <li key={s.booking.reference} className="py-3">
                      <Link
                        href={`/admin/pos/${s.booking.reference}`}
                        className="font-medium hover:underline"
                      >
                        {s.booking.guestName}
                      </Link>
                      <p className="text-xs text-muted">
                        {s.stayName} · {t("leaves {date}", { date: formatDate(s.booking.checkOut, locale) })}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          ) : (
            <Panel
              title={t("Recent activity")}
              href="/admin/staff"
              linkLabel={t("All activity")}
              t={t}
            >
              {activity.length === 0 ? (
                <p className="text-sm text-muted">{t("Nothing yet.")}</p>
              ) : (
                <ul className="space-y-3">
                  {activity.map((a) => (
                    <li key={a.id} className="flex gap-3 text-sm">
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-leaf-deep"
                        aria-hidden
                      />
                      <span>
                        <span className="font-medium">{messageT(a.action)}</span>
                        {a.target ? (
                          <span className="text-muted"> · {a.target}</span>
                        ) : null}
                        <span className="block text-xs text-muted">
                          {messageT(a.staffName)} · {when(a.createdAt, locale)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}
        </div>
      </Container>
    </section>
  );
}
