import type { Metadata } from "next";
import { getAdminI18n, getAdminT } from "@/lib/i18n/admin-server";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { sriLankaToday } from "@/lib/booking";
import { addDays, addMonths, isDate, monthLabel, sourceOrder, sourcesReport } from "@/lib/reports";
import { formatDate } from "@/components/booking/format";
import ReportFrame, { CurrencyFields, PeriodForm, Section, Table, currencyQuery, fieldClass } from "@/components/admin/reports/ReportFrame";
import { currencyFromParams, moneyFormatter } from "@/lib/currency";
import { BarList, Donut, Stat, pct, seriesColors } from "@/components/admin/reports/charts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Booking sources report"), robots: { index: false } };
}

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
  const { t, locale } = await getAdminI18n();
  const label = (g: { label: string }) => t(g.label);

  return (
    <ReportFrame
      title={t("Booking sources report")}
      period={t("Check-in {from} – {to}", { from: formatDate(p.from, locale), to: formatDate(p.to, locale) })}
      printedBy={admin.name}
      csvHref={`/api/admin/reports/csv?report=sources&from=${p.from}&to=${p.to}${currencyQuery(currency)}`}
      currency={currency}
      controls={
        <PeriodForm>
          <label className="text-xs uppercase tracking-[0.15em] text-muted">
            {t("Period")}
            <select name="range" defaultValue={p.preset} className={fieldClass}>
              {presets.map((o) => (
                <option key={o.value} value={o.value}>{t(o.label)}</option>
              ))}
            </select>
          </label>
          <label className="text-xs uppercase tracking-[0.15em] text-muted">
            {t("From (custom)")}
            <input type="date" name="from" defaultValue={p.from} className={fieldClass} />
          </label>
          <label className="text-xs uppercase tracking-[0.15em] text-muted">
            {t("To (custom)")}
            <input type="date" name="to" defaultValue={p.to} className={fieldClass} />
          </label>
          <CurrencyFields choice={currency} />
        </PeriodForm>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 print:grid-cols-4">
        <Stat label={t("Bookings")} value={String(r.totalBookings)} />
        <Stat label={t("Booking value")} value={usd(r.totalRevenue)} sub={t("total of these bookings")} />
        <Stat
          label={t("Walk-in guests")}
          value={String(r.walkIns)}
          sub={r.totalBookings ? t("{percent} of bookings", { percent: pct(r.walkIns / r.totalBookings) }) : undefined}
        />
        <Stat label={t("Average booking")} value={usd(r.totalBookings ? r.totalRevenue / r.totalBookings : 0)} />
      </div>

      <div className="grid gap-5 md:grid-cols-2 print:grid-cols-2">
        <Section title={t("Bookings by source")} note={t("Share of the number of bookings")}>
          <Donut
            title={t("Bookings by source")}
            centerValue={String(r.totalBookings)}
            centerLabel={t("bookings")}
            parts={shown.map((g) => ({ label: label(g), value: g.bookings, color: sourceColor(g.source), display: String(g.bookings) }))}
          />
        </Section>
        <Section title={t("Booking value by source")} note={`${currency.currency}, ${t("highest first")}`}>
          <BarList
            title={t("Booking value by source")}
            items={[...shown].sort((a, b) => b.revenue - a.revenue).map((g) => ({ label: label(g), value: g.revenue, display: usd(g.revenue), color: sourceColor(g.source) }))}
          />
        </Section>
      </div>

      <div className="grid gap-5 md:grid-cols-2 print:grid-cols-2">
        <Section title={t("Walk-in guests: payment")} note={t("How the walk-in stays in this period are paid")}>
          <Donut
            title={t("Walk-in guests by payment")}
            centerValue={String(r.walkIns)}
            centerLabel={t("walk-ins")}
            parts={[
              { label: t("Paid in full"), value: r.walkInPayment.full, color: seriesColors[0], display: String(r.walkInPayment.full) },
              { label: t("50% paid"), value: r.walkInPayment.part, color: seriesColors[1], display: String(r.walkInPayment.part) },
              { label: t("Not paid yet"), value: r.walkInPayment.none, color: seriesColors[2], display: String(r.walkInPayment.none) },
            ]}
          />
        </Section>
        <Section title={t("Nights booked by source")}>
          <BarList
            title={t("Nights booked by source")}
            items={[...shown].sort((a, b) => b.nights - a.nights).map((g) => ({ label: label(g), value: g.nights, display: t("{count} nights", { count: g.nights }), color: sourceColor(g.source) }))}
          />
        </Section>
      </div>

      <Section title={t("By source")}>
        <Table
          head={[t("Source"), t("Bookings"), t("Share"), t("Nights"), t("Guests"), t("Booking value"), t("Average booking")]}
          align={["left", "right", "right", "right", "right", "right", "right"]}
          rows={r.groups.map((g) => [
            <span key="s" className="flex items-center gap-2">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: sourceColor(g.source) }} />
              {label(g)}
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
        <Section title={t("Bookings per month")}>
          <Table
            head={[t("Month"), ...r.groups.map(label), t("Total")]}
            align={["left", ...r.groups.map(() => "right" as const), "right"]}
            rows={r.perMonth.map((m) => [monthLabel(m.month, false, locale), ...sourceOrder.map((s) => m.counts[s] || "-"), Object.values(m.counts).reduce((n, c) => n + c, 0)])}
          />
        </Section>
      )}
    </ReportFrame>
  );
}
