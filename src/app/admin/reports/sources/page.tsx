import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { sriLankaToday } from "@/lib/booking";
import { addDays, addMonths, isDate, monthLabel, sourceOrder, sourcesReport } from "@/lib/reports";
import { formatDate } from "@/components/booking/format";
import ReportFrame, { CurrencyFields, PeriodForm, Section, Table, currencyQuery, fieldClass } from "@/components/admin/reports/ReportFrame";
import { currencyFromParams, moneyFormatter } from "@/lib/currency";
import { BarList, Donut, Stat, pct, seriesColors } from "@/components/admin/reports/charts";

export const metadata: Metadata = { title: "Booking sources report", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Each source keeps its own colour in every chart
const sourceColor = (source: string) => seriesColors[sourceOrder.indexOf(source)] ?? seriesColors[6];

const presets = [
  { value: "this-month", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "last-3-months", label: "Last 3 months" },
  { value: "this-year", label: "This year" },
  { value: "custom", label: "Custom dates" },
];

function period(params: Record<string, string | string[] | undefined>) {
  const today = sriLankaToday();
  const month = today.slice(0, 7);
  const preset = typeof params.range === "string" ? params.range : "this-month";
  const endOf = (m: string) => addDays(`${addMonths(m, 1)}-01`, -1);
  if (preset === "custom" && isDate(params.from) && isDate(params.to) && params.from <= params.to) return { preset, from: params.from, to: params.to };
  if (preset === "last-month") return { preset, from: `${addMonths(month, -1)}-01`, to: endOf(addMonths(month, -1)) };
  if (preset === "last-3-months") return { preset, from: `${addMonths(month, -2)}-01`, to: endOf(month) };
  if (preset === "this-year") return { preset, from: `${today.slice(0, 4)}-01-01`, to: `${today.slice(0, 4)}-12-31` };
  return { preset: "this-month", from: `${month}-01`, to: endOf(month) };
}

// Where bookings come from (website, phone, WhatsApp, walk-in...), by check-in date.
export default async function SourcesReportPage({ searchParams }: Props) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const params = await searchParams;
  const p = period(params);
  const [r, currency] = await Promise.all([sourcesReport(p.from, p.to), currencyFromParams(params)]);
  const usd = moneyFormatter(currency); // USD, or LKR at the chosen rate
  const used = r.groups.filter((g) => g.bookings > 0);
  const shown = used.length ? used : r.groups.slice(0, 4);

  return (
    <ReportFrame
      title="Booking sources report"
      period={`Check-in ${formatDate(p.from)} – ${formatDate(p.to)}`}
      printedBy={admin.name}
      csvHref={`/api/admin/reports/csv?report=sources&from=${p.from}&to=${p.to}${currencyQuery(currency)}`}
      currency={currency}
      controls={
        <PeriodForm>
          <label className="text-xs uppercase tracking-[0.15em] text-muted">
            Period
            <select name="range" defaultValue={p.preset} className={fieldClass}>
              {presets.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>
          <label className="text-xs uppercase tracking-[0.15em] text-muted">
            From (custom)
            <input type="date" name="from" defaultValue={p.from} className={fieldClass} />
          </label>
          <label className="text-xs uppercase tracking-[0.15em] text-muted">
            To (custom)
            <input type="date" name="to" defaultValue={p.to} className={fieldClass} />
          </label>
          <CurrencyFields choice={currency} />
        </PeriodForm>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 print:grid-cols-4">
        <Stat label="Bookings" value={String(r.totalBookings)} />
        <Stat label="Booking value" value={usd(r.totalRevenue)} sub="total of these bookings" />
        <Stat label="Walk-in guests" value={String(r.walkIns)} sub={r.totalBookings ? `${pct(r.walkIns / r.totalBookings)} of bookings` : undefined} />
        <Stat label="Average booking" value={usd(r.totalBookings ? r.totalRevenue / r.totalBookings : 0)} />
      </div>

      <div className="grid gap-5 md:grid-cols-2 print:grid-cols-2">
        <Section title="Bookings by source" note="Share of the number of bookings">
          <Donut
            title="Bookings by source"
            centerValue={String(r.totalBookings)}
            centerLabel="bookings"
            parts={shown.map((g) => ({ label: g.label, value: g.bookings, color: sourceColor(g.source), display: String(g.bookings) }))}
          />
        </Section>
        <Section title="Booking value by source" note={`${currency.currency}, highest first`}>
          <BarList
            title="Booking value by source"
            items={[...shown].sort((a, b) => b.revenue - a.revenue).map((g) => ({ label: g.label, value: g.revenue, display: usd(g.revenue), color: sourceColor(g.source) }))}
          />
        </Section>
      </div>

      <div className="grid gap-5 md:grid-cols-2 print:grid-cols-2">
        <Section title="Walk-in guests: payment" note="How the walk-in stays in this period are paid">
          <Donut
            title="Walk-in guests by payment"
            centerValue={String(r.walkIns)}
            centerLabel="walk-ins"
            parts={[
              { label: "Paid in full", value: r.walkInPayment.full, color: seriesColors[0], display: String(r.walkInPayment.full) },
              { label: "50% paid", value: r.walkInPayment.part, color: seriesColors[1], display: String(r.walkInPayment.part) },
              { label: "Not paid yet", value: r.walkInPayment.none, color: seriesColors[2], display: String(r.walkInPayment.none) },
            ]}
          />
        </Section>
        <Section title="Nights booked by source">
          <BarList
            title="Nights booked by source"
            items={[...shown].sort((a, b) => b.nights - a.nights).map((g) => ({ label: g.label, value: g.nights, display: `${g.nights} nights`, color: sourceColor(g.source) }))}
          />
        </Section>
      </div>

      <Section title="By source">
        <Table
          head={["Source", "Bookings", "Share", "Nights", "Guests", "Booking value", "Average booking"]}
          align={["left", "right", "right", "right", "right", "right", "right"]}
          rows={r.groups.map((g) => [
            <span key="s" className="flex items-center gap-2">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: sourceColor(g.source) }} />
              {g.label}
            </span>,
            g.bookings,
            r.totalBookings ? pct(g.bookings / r.totalBookings) : "0%",
            g.nights,
            g.guests,
            usd(g.revenue),
            g.bookings ? usd(g.average) : "-",
          ])}
        />
      </Section>

      {r.perMonth.length > 1 && (
        <Section title="Bookings per month">
          <Table
            head={["Month", ...r.groups.map((g) => g.label), "Total"]}
            align={["left", ...r.groups.map(() => "right" as const), "right"]}
            rows={r.perMonth.map((m) => [monthLabel(m.month), ...sourceOrder.map((s) => m.counts[s] || "-"), Object.values(m.counts).reduce((n, c) => n + c, 0)])}
          />
        </Section>
      )}
    </ReportFrame>
  );
}
