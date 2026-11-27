import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { sriLankaToday } from "@/lib/booking";
import { mealPlanLabels } from "@/lib/pricing";
import { TOTAL_ROOMS, dailyReport, isDate, paymentState, sourceLabels, type DailyReport } from "@/lib/reports";
import { formatDate } from "@/components/booking/format";
import ReportFrame, { CurrencyFields, PeriodForm, Section, Table, currencyQuery, fieldClass } from "@/components/admin/reports/ReportFrame";
import { currencyFromParams, moneyFormatter } from "@/lib/currency";
import { ColumnChart, Meter, Stat } from "@/components/admin/reports/charts";

export const metadata: Metadata = { title: "Arrivals & departures", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type Row = DailyReport["arrivals"][number];

const guests = (r: Row) => `${r.booking.adults} adult${r.booking.adults === 1 ? "" : "s"}${r.booking.children ? `, ${r.booking.children} child${r.booking.children === 1 ? "" : "ren"}` : ""}`;
const guestCell = (r: Row) => (
  <span>
    <span className="font-medium">{r.booking.guestName}</span>
    <span className="block text-[11px] text-[#898781]">
      {r.booking.reference} · {sourceLabels[r.booking.source] ?? r.booking.source}
      {r.booking.guestPhone ? ` · ${r.booking.guestPhone}` : ""}
    </span>
  </span>
);

// Reception's list for one day: who arrives, who leaves (and what they still owe), who stays.
export default async function DailyReportPage({ searchParams }: Props) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const params = await searchParams;
  const d = params.date;
  const date = isDate(d) ? d : sriLankaToday();
  const [r, currency] = await Promise.all([dailyReport(date), currencyFromParams(params)]);
  const usd = moneyFormatter(currency); // USD, or LKR at the chosen rate

  return (
    <ReportFrame
      title="Arrivals & departures"
      period={formatDate(date)}
      printedBy={admin.name}
      csvHref={`/api/admin/reports/csv?report=today&date=${date}${currencyQuery(currency)}`}
      currency={currency}
      controls={
        <PeriodForm>
          <label className="text-xs uppercase tracking-[0.15em] text-muted">
            Date
            <input type="date" name="date" defaultValue={date} className={fieldClass} />
          </label>
          <CurrencyFields choice={currency} />
        </PeriodForm>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5 print:grid-cols-5">
        <Stat label="Arriving" value={String(r.arrivals.length)} sub={`${r.arrivals.reduce((n, a) => n + a.guests, 0)} guests`} />
        <Stat label="Leaving" value={String(r.departures.length)} sub={`${r.departures.reduce((n, a) => n + a.guests, 0)} guests`} />
        <Stat label="Staying tonight" value={String(r.staying.length)} sub={`${r.guestsTonight} guests`} />
        <Stat label="Rooms in use tonight" value={`${r.roomsTonight} of ${TOTAL_ROOMS}`} sub={r.closedTonight ? `${r.closedTonight} closed` : undefined} />
        <Stat label="To collect at check-out" value={usd(r.dueAtDeparture)} sub="from guests leaving" />
      </div>

      <div className="grid gap-5 md:grid-cols-[1fr_2fr] print:grid-cols-[1fr_2fr]">
        <Section title="Tonight">
          <div className="space-y-5">
            <Meter label="Rooms in use" value={r.roomsTonight} max={TOTAL_ROOMS} display={`${r.roomsTonight} of ${TOTAL_ROOMS}`} />
            <p className="text-sm text-[#52514e]">
              <strong className="text-[#0b0b0b]">{Math.max(0, TOTAL_ROOMS - r.roomsTonight - r.closedTonight)}</strong> room
              {TOTAL_ROOMS - r.roomsTonight - r.closedTonight === 1 ? "" : "s"} free for walk-in guests
              {r.closedTonight ? ` · ${r.closedTonight} closed` : ""}
            </p>
          </div>
        </Section>
        <Section title="Next 7 nights" note={`Rooms in use, out of ${TOTAL_ROOMS}`}>
          <ColumnChart
            title="Rooms in use for the next 7 nights"
            height={180}
            yMax={TOTAL_ROOMS}
            highlight={0}
            format={(n) => String(n)}
            data={r.nextWeek.map((n) => ({ label: formatDate(n.night).slice(0, 3), value: n.used, tip: `${formatDate(n.night)}: ${n.used} of ${TOTAL_ROOMS} rooms` }))}
          />
        </Section>
      </div>

      <Section title={`Arriving (${r.arrivals.length})`}>
        <Table
          head={["Guest", "Room / villa", "Stay", "Guests", "Meal plan", "Still to pay", "Check-in form"]}
          align={["left", "left", "left", "left", "left", "right", "left"]}
          empty="No arrivals."
          rows={r.arrivals.map((a) => [
            guestCell(a),
            a.stayName,
            `${a.nights} night${a.nights === 1 ? "" : "s"}, until ${formatDate(a.booking.checkOut)}`,
            guests(a),
            mealPlanLabels[a.booking.mealPlan],
            a.due ? usd(a.due) : "Paid",
            a.booking.source !== "walk-in" ? "Booked ahead" : a.checkInFormId ? <Link key="f" href={`/admin/check-in/${a.checkInFormId}`} className="text-leaf-deep">✓ Filled</Link> : "Not yet",
          ])}
        />
      </Section>

      <Section title={`Leaving (${r.departures.length})`} note="Collect anything still to pay before the guest leaves">
        <Table
          head={["Guest", "Room / villa", "Stayed", "Payment", "Still to pay"]}
          align={["left", "left", "left", "left", "right"]}
          empty="No departures."
          rows={r.departures.map((a) => [guestCell(a), a.stayName, `${formatDate(a.booking.checkIn)} → ${formatDate(a.booking.checkOut)}`, paymentState(a.booking), a.due ? <strong key="d">{usd(a.due)}</strong> : "-"])}
        />
      </Section>

      <Section title={`Staying tonight (${r.staying.length})`}>
        <Table
          head={["Guest", "Room / villa", "Dates", "Guests", "Meal plan"]}
          empty="Nobody is staying tonight."
          rows={r.staying.map((a) => [guestCell(a), a.stayName, `${formatDate(a.booking.checkIn)} → ${formatDate(a.booking.checkOut)}`, guests(a), mealPlanLabels[a.booking.mealPlan]])}
        />
      </Section>
    </ReportFrame>
  );
}
