import type { Metadata } from "next";
import { getAdminI18n, getAdminT } from "@/lib/i18n/admin-server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { sriLankaToday } from "@/lib/booking";
import { mealPlanLabels } from "@/lib/pricing";
import { TOTAL_ROOMS, isMonth, monthLabel, monthShort, paymentState, revenueReport, sourceLabels } from "@/lib/reports";
import { formatDate } from "@/components/booking/format";
import ReportFrame, { CurrencyFields, PeriodForm, Section, Table, currencyQuery, fieldClass } from "@/components/admin/reports/ReportFrame";
import { currencyFromParams, moneyFormatter } from "@/lib/currency";
import { BarList, ColumnChart, Donut, Stat, pct, seriesColors } from "@/components/admin/reports/charts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Revenue & occupancy report"), robots: { index: false } };
}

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
  const { t, locale } = await getAdminI18n();
  const month_ = (m: string) => monthLabel(m, false, locale);
  const date_ = (iso: string) => formatDate(iso, locale);

  return (
    <ReportFrame
      title={t("Revenue & occupancy report")}
      period={month_(month)}
      printedBy={admin.name}
      csvHref={`/api/admin/reports/csv?report=revenue&month=${month}${currencyQuery(currency)}`}
      currency={currency}
      controls={
        <PeriodForm>
          <label className="text-xs uppercase tracking-[0.15em] text-muted">
            {t("Month")}
            <input type="month" name="month" defaultValue={month} className={fieldClass} />
          </label>
          <CurrencyFields choice={currency} />
        </PeriodForm>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5 print:grid-cols-5">
        <Stat label={t("Revenue")} value={usd(r.revenue)} sub={t("for the nights stayed this month")} />
        <Stat label={t("Occupancy")} value={pct(r.occupancy)} sub={t("{sold} of {open} room-nights", { sold: r.roomNightsSold, open: r.roomNightsOpen })} />
        <Stat label={t("Average per night booked")} value={usd(r.averagePerNight)} sub={t("{count} nights booked", { count: r.bookingNights })} />
        <Stat label={t("Arrivals")} value={String(r.arrivalsCount)} sub={t("{count} bookings stayed this month", { count: r.bookingsCount })} />
        <Stat
          label={t("Average stay")}
          value={r.averageStay ? t("{count} nights", { count: r.averageStay.toFixed(1) }) : "-"}
          sub={t("of this month's arrivals")}
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2 print:grid-cols-2">
        <Section title={t("Paid and still to pay")} note={t("Share of this month's revenue")}>
          <Donut
            title={t("Paid and still to pay")}
            centerValue={pct(r.revenue ? r.paid / r.revenue : 0)}
            centerLabel={t("paid")}
            parts={[
              { label: t("Paid"), value: r.paid, color: seriesColors[0], display: usd(r.paid) },
              { label: t("Still to pay"), value: r.due, color: seriesColors[1], display: usd(r.due) },
            ]}
          />
        </Section>
        <Section title={t("Revenue by room / villa")} note={t("Nights stayed this month")}>
          <BarList
            title={t("Revenue by room or villa")}
            items={r.stayRows.map((s) => ({ label: s.name, value: s.revenue, display: `${usd(s.revenue)} · ${t("{count} n", { count: s.nights })}` }))}
          />
        </Section>
      </div>

      <Section
        title={t("Revenue, last 12 months")}
        note={`${currency.currency}, ${t("{from} to {to}", { from: month_(r.trend[0].month), to: month_(month) })}`}
      >
        <ColumnChart
          title={t("Revenue for the last 12 months")}
          highlight={11}
          format={(n) =>
            n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString("en-US", { maximumFractionDigits: 1 })}M` : n >= 10_000 ? `${Math.round(n / 1000)}K` : Math.round(n).toLocaleString("en-US")
          }
          data={r.trend.map((x) => ({ label: monthShort(x.month, locale), value: (x.revenue / 100) * factor, tip: `${month_(x.month)}: ${usd(x.revenue)}` }))}
        />
      </Section>

      <Section
        title={t("Rooms in use each night")}
        note={`${t("Out of {total} rooms (the Full Villa uses its 4 rooms)", { total: TOTAL_ROOMS })}${
          r.roomNightsClosed ? ` · ${t("{count} room-nights closed", { count: r.roomNightsClosed })}` : ""
        }`}
      >
        <ColumnChart
          title={t("Rooms in use each night")}
          yMax={TOTAL_ROOMS}
          format={(n) => String(n)}
          data={r.perNight.map((d) => ({
            label: day(d.night),
            value: d.used,
            tip: `${date_(d.night)}: ${t("{used} of {total} rooms", { used: d.used, total: TOTAL_ROOMS })}${d.closed ? `, ${t("{count} closed", { count: d.closed })}` : ""}`,
          }))}
        />
      </Section>

      <Section title={t("Bookings this month")} note={t("Revenue is the share of each booking for its nights in this month")}>
        <Table
          align={["left", "left", "left", "left", "right", "right", "left"]}
          head={[t("Booking"), t("Guest"), t("Room / villa"), t("Dates"), t("Nights"), t("Revenue"), t("Payment")]}
          empty={t("No bookings this month.")}
          rows={r.lines.map((l) => [
            <Link key="r" href="/admin/bookings?view=all" className="whitespace-nowrap font-medium hover:text-leaf-deep">{l.booking.reference}</Link>,
            <span key="g">
              {l.booking.guestName}
              <span className="block text-[11px] text-[#898781]">{sourceLabels[l.booking.source] ? t(sourceLabels[l.booking.source]) : l.booking.source} · {t(mealPlanLabels[l.booking.mealPlan])}</span>
            </span>,
            l.stayName,
            `${date_(l.booking.checkIn)} → ${date_(l.booking.checkOut)}`,
            l.inside,
            usd(l.revenue),
            t(paymentState(l.booking)),
          ])}
        />
      </Section>
    </ReportFrame>
  );
}
