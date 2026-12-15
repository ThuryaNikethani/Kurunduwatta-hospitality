import type { Metadata } from "next";
import { getAdminI18n, getAdminT } from "@/lib/i18n/admin-server";
import type { T } from "@/lib/i18n/translate";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { sriLankaToday } from "@/lib/booking";
import { mealPlanLabels } from "@/lib/pricing";
import { TOTAL_ROOMS, dailyReport, isDate, paymentState, sourceLabels, type DailyReport } from "@/lib/reports";
import { formatDate, weekdayLabel } from "@/components/booking/format";
import ReportFrame, { CurrencyFields, PeriodForm, Section, Table, currencyQuery, fieldClass } from "@/components/admin/reports/ReportFrame";
import { currencyFromParams, moneyFormatter } from "@/lib/currency";
import { ColumnChart, Meter, Stat } from "@/components/admin/reports/charts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Arrivals & departures"), robots: { index: false } };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type Row = DailyReport["arrivals"][number];

const guests = (t: T, r: Row) =>
  [
    t(r.booking.adults === 1 ? "{count} adult" : "{count} adults", { count: r.booking.adults }),
    r.booking.children ? t(r.booking.children === 1 ? "{count} child" : "{count} children", { count: r.booking.children }) : "",
  ]
    .filter(Boolean)
    .join(", ");
const guestCell = (t: T, r: Row) => (
  <span>
    <span className="font-medium">{r.booking.guestName}</span>
    <span className="block text-[11px] text-[#898781]">
      {r.booking.reference} · {sourceLabels[r.booking.source] ? t(sourceLabels[r.booking.source]) : r.booking.source}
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
  const { t, locale } = await getAdminI18n();
  const date_ = (iso: string) => formatDate(iso, locale);
  const free = Math.max(0, TOTAL_ROOMS - r.roomsTonight - r.closedTonight);

  return (
    <ReportFrame
      title={t("Arrivals & departures")}
      period={date_(date)}
      printedBy={admin.name}
      csvHref={`/api/admin/reports/csv?report=today&date=${date}${currencyQuery(currency)}`}
      currency={currency}
      controls={
        <PeriodForm>
          <label className="text-xs uppercase tracking-[0.15em] text-muted">
            {t("Date")}
            <input type="date" name="date" defaultValue={date} className={fieldClass} />
          </label>
          <CurrencyFields choice={currency} />
        </PeriodForm>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5 print:grid-cols-5">
        <Stat label={t("Arriving")} value={String(r.arrivals.length)} sub={t("{count} guests", { count: r.arrivals.reduce((n, a) => n + a.guests, 0) })} />
        <Stat label={t("Leaving")} value={String(r.departures.length)} sub={t("{count} guests", { count: r.departures.reduce((n, a) => n + a.guests, 0) })} />
        <Stat label={t("Staying tonight")} value={String(r.staying.length)} sub={t("{count} guests", { count: r.guestsTonight })} />
        <Stat
          label={t("Rooms in use tonight")}
          value={t("{used} of {total}", { used: r.roomsTonight, total: TOTAL_ROOMS })}
          sub={r.closedTonight ? t("{count} closed", { count: r.closedTonight }) : undefined}
        />
        <Stat label={t("To collect at check-out")} value={usd(r.dueAtDeparture)} sub={t("from guests leaving")} />
      </div>

      <div className="grid gap-5 md:grid-cols-[1fr_2fr] print:grid-cols-[1fr_2fr]">
        <Section title={t("Tonight")}>
          <div className="space-y-5">
            <Meter label={t("Rooms in use")} value={r.roomsTonight} max={TOTAL_ROOMS} display={t("{used} of {total}", { used: r.roomsTonight, total: TOTAL_ROOMS })} />
            <p className="text-sm text-[#52514e]">
              <strong className="text-[#0b0b0b]">{free}</strong>{" "}
              {t(TOTAL_ROOMS - r.roomsTonight - r.closedTonight === 1 ? "room free for walk-in guests" : "rooms free for walk-in guests")}
              {r.closedTonight ? ` · ${t("{count} closed", { count: r.closedTonight })}` : ""}
            </p>
          </div>
        </Section>
        <Section title={t("Next 7 nights")} note={t("Rooms in use, out of {total}", { total: TOTAL_ROOMS })}>
          <ColumnChart
            title={t("Rooms in use for the next 7 nights")}
            height={180}
            yMax={TOTAL_ROOMS}
            highlight={0}
            format={(n) => String(n)}
            data={r.nextWeek.map((n) => ({
              label: weekdayLabel(n.night, locale),
              value: n.used,
              tip: `${date_(n.night)}: ${t("{used} of {total} rooms", { used: n.used, total: TOTAL_ROOMS })}`,
            }))}
          />
        </Section>
      </div>

      <Section title={`${t("Arriving")} (${r.arrivals.length})`}>
        <Table
          head={[t("Guest"), t("Room / villa"), t("Stay"), t("Guests"), t("Meal plan"), t("Still to pay"), t("Check-in form")]}
          align={["left", "left", "left", "left", "left", "right", "left"]}
          empty={t("No arrivals.")}
          rows={r.arrivals.map((a) => [
            guestCell(t, a),
            a.stayName,
            t(a.nights === 1 ? "{count} night, until {date}" : "{count} nights, until {date}", { count: a.nights, date: date_(a.booking.checkOut) }),
            guests(t, a),
            t(mealPlanLabels[a.booking.mealPlan]),
            a.due ? usd(a.due) : t("Paid"),
            a.booking.source !== "walk-in" ? (
              t("Booked ahead")
            ) : a.checkInFormId ? (
              <Link key="f" href={`/admin/check-in/${a.checkInFormId}`} className="text-leaf-deep">
                ✓ {t("Filled")}
              </Link>
            ) : (
              t("Not yet")
            ),
          ])}
        />
      </Section>

      <Section title={`${t("Leaving")} (${r.departures.length})`} note={t("Collect anything still to pay before the guest leaves")}>
        <Table
          head={[t("Guest"), t("Room / villa"), t("Stayed"), t("Payment"), t("Still to pay")]}
          align={["left", "left", "left", "left", "right"]}
          empty={t("No departures.")}
          rows={r.departures.map((a) => [
            guestCell(t, a),
            a.stayName,
            `${date_(a.booking.checkIn)} → ${date_(a.booking.checkOut)}`,
            t(paymentState(a.booking)),
            a.due ? <strong key="d">{usd(a.due)}</strong> : "-",
          ])}
        />
      </Section>

      <Section title={`${t("Staying tonight")} (${r.staying.length})`}>
        <Table
          head={[t("Guest"), t("Room / villa"), t("Dates"), t("Guests"), t("Meal plan")]}
          empty={t("Nobody is staying tonight.")}
          rows={r.staying.map((a) => [
            guestCell(t, a),
            a.stayName,
            `${date_(a.booking.checkIn)} → ${date_(a.booking.checkOut)}`,
            guests(t, a),
            t(mealPlanLabels[a.booking.mealPlan]),
          ])}
        />
      </Section>
    </ReportFrame>
  );
}
