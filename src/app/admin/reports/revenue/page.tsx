import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { sriLankaToday } from "@/lib/booking";
import { mealPlanLabels } from "@/lib/pricing";
import { TOTAL_ROOMS, isMonth, monthLabel, paymentState, revenueReport, sourceLabels } from "@/lib/reports";
import { formatDate } from "@/components/booking/format";
import ReportFrame, { CurrencyFields, PeriodForm, Section, Table, currencyQuery, fieldClass } from "@/components/admin/reports/ReportFrame";
import { currencyFromParams, moneyFormatter } from "@/lib/currency";
import { BarList, ColumnChart, Donut, Stat, pct, seriesColors } from "@/components/admin/reports/charts";

export const metadata: Metadata = { title: "Revenue & occupancy report", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const day = (iso: string) => String(Number(iso.slice(8, 10)));

// Monthly revenue and occupancy, with the last 12 months for comparison.
export default async function RevenueReportPage({ searchParams }: Props) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const params = await searchParams;
  const m = params.month;
  const month = isMonth(m) ? m : sriLankaToday().slice(0, 7);
  const [r, currency] = await Promise.all([revenueReport(month), currencyFromParams(params)]);
  const usd = moneyFormatter(currency); // USD, or LKR at the chosen rate
  const factor = currency.currency === "LKR" ? currency.rate : 1;

  return (
    <ReportFrame
      title="Revenue & occupancy report"
      period={monthLabel(month)}
      printedBy={admin.name}
      csvHref={`/api/admin/reports/csv?report=revenue&month=${month}${currencyQuery(currency)}`}
      currency={currency}
      controls={
        <PeriodForm>
          <label className="text-xs uppercase tracking-[0.15em] text-muted">
            Month
            <input type="month" name="month" defaultValue={month} className={fieldClass} />
          </label>
          <CurrencyFields choice={currency} />
        </PeriodForm>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5 print:grid-cols-5">
        <Stat label="Revenue" value={usd(r.revenue)} sub="for the nights stayed this month" />
        <Stat label="Occupancy" value={pct(r.occupancy)} sub={`${r.roomNightsSold} of ${r.roomNightsOpen} room-nights`} />
        <Stat label="Average per night booked" value={usd(r.averagePerNight)} sub={`${r.bookingNights} nights booked`} />
        <Stat label="Arrivals" value={String(r.arrivalsCount)} sub={`${r.bookingsCount} bookings stayed this month`} />
        <Stat label="Average stay" value={r.averageStay ? `${r.averageStay.toFixed(1)} nights` : "-"} sub="of this month's arrivals" />
      </div>

      <div className="grid gap-5 md:grid-cols-2 print:grid-cols-2">
        <Section title="Paid and still to pay" note="Share of this month's revenue">
          <Donut
            title="Paid and still to pay"
            centerValue={pct(r.revenue ? r.paid / r.revenue : 0)}
            centerLabel="paid"
            parts={[
              { label: "Paid", value: r.paid, color: seriesColors[0], display: usd(r.paid) },
              { label: "Still to pay", value: r.due, color: seriesColors[1], display: usd(r.due) },
            ]}
          />
        </Section>
        <Section title="Revenue by room / villa" note="Nights stayed this month">
          <BarList
            title="Revenue by room or villa"
            items={r.stayRows.map((s) => ({ label: s.name, value: s.revenue, display: `${usd(s.revenue)} · ${s.nights} n` }))}
          />
        </Section>
      </div>

      <Section title="Revenue, last 12 months" note={`${currency.currency}, ${monthLabel(r.trend[0].month)} to ${monthLabel(month)}`}>
        <ColumnChart
          title="Revenue for the last 12 months"
          highlight={11}
          format={(n) =>
            n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString("en-US", { maximumFractionDigits: 1 })}M` : n >= 10_000 ? `${Math.round(n / 1000)}K` : Math.round(n).toLocaleString("en-US")
          }
          data={r.trend.map((t) => ({ label: monthLabel(t.month, true).split(" ")[0], value: (t.revenue / 100) * factor, tip: `${monthLabel(t.month)}: ${usd(t.revenue)}` }))}
        />
      </Section>

      <Section title="Rooms in use each night" note={`Out of ${TOTAL_ROOMS} rooms (the Full Villa uses its 4 rooms)${r.roomNightsClosed ? ` · ${r.roomNightsClosed} room-nights closed` : ""}`}>
        <ColumnChart
          title="Rooms in use each night"
          yMax={TOTAL_ROOMS}
          format={(n) => String(n)}
          data={r.perNight.map((d) => ({ label: day(d.night), value: d.used, tip: `${formatDate(d.night)}: ${d.used} of ${TOTAL_ROOMS} rooms${d.closed ? `, ${d.closed} closed` : ""}` }))}
        />
      </Section>

      <Section title="Bookings this month" note="Revenue is the share of each booking for its nights in this month">
        <Table
          align={["left", "left", "left", "left", "right", "right", "left"]}
          head={["Booking", "Guest", "Room / villa", "Dates", "Nights", "Revenue", "Payment"]}
          empty="No bookings this month."
          rows={r.lines.map((l) => [
            <Link key="r" href="/admin/bookings?view=all" className="whitespace-nowrap font-medium hover:text-leaf-deep">{l.booking.reference}</Link>,
            <span key="g">
              {l.booking.guestName}
              <span className="block text-[11px] text-[#898781]">{sourceLabels[l.booking.source] ?? l.booking.source} · {mealPlanLabels[l.booking.mealPlan]}</span>
            </span>,
            l.stayName,
            `${formatDate(l.booking.checkIn)} → ${formatDate(l.booking.checkOut)}`,
            l.inside,
            usd(l.revenue),
            paymentState(l.booking),
          ])}
        />
      </Section>
    </ReportFrame>
  );
}
