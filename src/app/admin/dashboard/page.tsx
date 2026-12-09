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
  revenueReport,
} from "@/lib/reports";
import { boardOrders } from "@/lib/folio";
import { countPendingReviews } from "@/lib/review-store";
import { recentActivity } from "@/lib/staff";
import { formatDate } from "@/components/booking/format";
import Container from "@/components/ui/Container";
import {
  ColumnChart,
  Meter,
  pct,
  usd,
} from "@/components/admin/reports/charts";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false },
};

const hello = () => {
  const hour = Number(
    new Date().toLocaleString("en-GB", {
      timeZone: "Asia/Colombo",
      hour: "2-digit",
      hour12: false,
    }),
  );
  return hour < 12
    ? "Good morning"
    : hour < 17
      ? "Good afternoon"
      : "Good evening";
};
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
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
}: {
  href: string;
  label: string;
  value: string | number;
  sub: string;
  icon: string;
  alert?: boolean;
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
            Needs action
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
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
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
            {linkLabel ?? "Open"} →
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
      label: "Walk-in guest",
      icon: "M12 5v14M5 12h14",
    },
    {
      href: "/admin/new",
      label: "Add booking / block",
      icon: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
    },
    {
      href: "/admin/pos/guests",
      label: "Find a guest",
      icon: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35",
    },
    {
      href: "/admin/calendar",
      label: "Occupancy calendar",
      icon: "M3 3h18v18H3zM3 9h18M9 21V9",
    },
    {
      href: "/admin/reports/today",
      label: "Today's report",
      icon: "M3 3v18h18M7 16v-4M12 16V8M17 16v-7",
    },
  ];

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        {/* Welcome */}
        <div className="leaf-pattern theme-dark relative overflow-hidden rounded-3xl p-8 text-cream md:p-10">
          <p className="eyebrow">{formatDate(today)}</p>
          <h1 className="mt-3 font-display text-4xl md:text-5xl">
            {hello()}
            {firstName}
          </h1>
          <p className="mt-2 max-w-xl text-cream/75">
            {day.roomsTonight} of {TOTAL_ROOMS} rooms in use tonight ·{" "}
            {day.arrivals.length} arriving · {day.departures.length} leaving
            today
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
            label="Staying tonight"
            value={day.staying.length}
            sub={`${day.guestsTonight} guests`}
            icon="M3 21V8l9-5 9 5v13M9 21v-6h6v6"
          />
          <Tile
            href="/admin/reports/today"
            label="Arriving today"
            value={day.arrivals.length}
            sub="Check-ins"
            icon="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"
          />
          <Tile
            href="/admin/reports/today"
            label="Leaving today"
            value={day.departures.length}
            sub={
              day.dueAtDeparture
                ? `${usd(day.dueAtDeparture)} to collect`
                : "Nothing to collect"
            }
            icon="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"
          />
          <Tile
            href="/admin/bookings"
            label="New booking requests"
            value={newRequests}
            sub="Waiting for confirmation"
            icon="M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"
            alert={newRequests > 0}
          />
          <Tile
            href="/admin/pos"
            label="Guest orders waiting"
            value={ordersWaiting}
            sub="To accept"
            icon="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0"
            alert={ordersWaiting > 0}
          />
          <Tile
            href="/admin/reviews"
            label="Reviews waiting"
            value={reviewsWaiting}
            sub="To approve"
            icon="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"
            alert={reviewsWaiting > 0}
          />
        </div>

        {/* This month */}
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Panel
              title={`Revenue · ${monthLabel(month)}`}
              href="/admin/reports/revenue"
              linkLabel="Full report"
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.15em] text-muted">
                    Revenue
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">
                    {usd(rev.revenue)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.15em] text-muted">
                    Paid
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">{usd(rev.paid)}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.15em] text-muted">
                    Still to pay
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">{usd(rev.due)}</p>
                </div>
              </div>
              <div className="mt-6">
                <ColumnChart
                  title="Revenue, last 12 months (USD)"
                  data={rev.trend.map((t) => ({
                    label: monthLabel(t.month, true).split(" ")[0],
                    value: Math.round(t.revenue / 100),
                    tip: `${monthLabel(t.month)}: ${usd(t.revenue)}`,
                  }))}
                  highlight={11}
                />
              </div>
            </Panel>
          </div>
          <Panel title="Rooms" href="/admin/calendar" linkLabel="Calendar">
            <div className="space-y-5">
              <Meter
                label="Occupancy this month"
                value={rev.occupancy}
                max={1}
                display={pct(rev.occupancy)}
              />
              <Meter
                label="Rooms in use tonight"
                value={day.roomsTonight}
                max={TOTAL_ROOMS}
                display={`${day.roomsTonight} / ${TOTAL_ROOMS}`}
              />
            </div>
            <p className="mt-6 mb-2 text-xs uppercase tracking-[0.15em] text-muted">
              Next 7 nights
            </p>
            <div className="flex h-36 items-end gap-2" role="img" aria-label="Rooms in use, next 7 nights">
              {day.nextWeek.map((n) => (
                <div key={n.night} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${formatDate(n.night)}: ${n.used} of ${TOTAL_ROOMS} rooms`}>
                  <span className="text-xs font-semibold tabular-nums">{n.used}</span>
                  <div className="flex min-h-0 w-full flex-1 flex-col justify-end rounded-t-md bg-[#d3ead9]">
                    <div className="w-full rounded-t-md bg-[#1f8a4c]" style={{ height: `${(n.used / TOTAL_ROOMS) * 100}%` }} />
                  </div>
                  <span className="text-[11px] text-muted">{formatDate(n.night).split(",")[0]}</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        {/* Today's guests and recent work */}
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <Panel
            title="Arriving today"
            href="/admin/reports/today"
            linkLabel="Today's report"
          >
            {day.arrivals.length === 0 ? (
              <p className="text-sm text-muted">No arrivals today.</p>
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
                      {a.stayName} · {a.nights} night{a.nights === 1 ? "" : "s"}{" "}
                      · {a.guests} guest{a.guests === 1 ? "" : "s"}
                      {a.due > 0 ? ` · ${usd(a.due)} to pay` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel
            title="Leaving today"
            href="/admin/pos/guests"
            linkLabel="Guests staying"
          >
            {day.departures.length === 0 ? (
              <p className="text-sm text-muted">No departures today.</p>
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
                      {d.due > 0 ? ` · ${usd(d.due)} to collect` : " · Paid"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          {activity === null ? (
            <Panel
              title="Staying tonight"
              href="/admin/pos/guests"
              linkLabel="Guests staying"
            >
              {day.staying.length === 0 ? (
                <p className="text-sm text-muted">No one staying tonight.</p>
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
                        {s.stayName} · leaves {formatDate(s.booking.checkOut)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          ) : (
            <Panel
              title="Recent activity"
              href="/admin/staff"
              linkLabel="All activity"
            >
              {activity.length === 0 ? (
                <p className="text-sm text-muted">Nothing yet.</p>
              ) : (
                <ul className="space-y-3">
                  {activity.map((a) => (
                    <li key={a.id} className="flex gap-3 text-sm">
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-leaf-deep"
                        aria-hidden
                      />
                      <span>
                        <span className="font-medium">{a.action}</span>
                        {a.target ? (
                          <span className="text-muted"> · {a.target}</span>
                        ) : null}
                        <span className="block text-xs text-muted">
                          {a.staffName} · {when(a.createdAt)}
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
