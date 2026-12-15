import type { Metadata } from "next";
import { getAdminI18n, getAdminT } from "@/lib/i18n/admin-server";
import type { T } from "@/lib/i18n/translate";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { sriLankaToday } from "@/lib/booking";
import { mealPlanLabels } from "@/lib/pricing";
import { isDate, kitchenReport } from "@/lib/reports";
import { formatDate } from "@/components/booking/format";
import ReportFrame, { PeriodForm, Section, Table, fieldClass } from "@/components/admin/reports/ReportFrame";
import { BarList, Donut, Stat, seriesColors } from "@/components/admin/reports/charts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Kitchen report"), robots: { index: false } };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const people = (p: { adults: number; children: number }) => p.adults + p.children;
const split = (t: T, p: { adults: number; children: number }) =>
  [t(p.adults === 1 ? "{count} adult" : "{count} adults", { count: p.adults }), p.children ? t(p.children === 1 ? "{count} child" : "{count} children", { count: p.children }) : ""]
    .filter(Boolean)
    .join(", ");

// The kitchen's day: meals to prepare, guests by meal plan, and dietary needs / allergies.
export default async function KitchenReportPage({ searchParams }: Props) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const d = (await searchParams).date;
  const date = isDate(d) ? d : sriLankaToday();
  const r = await kitchenReport(date);
  const { t, locale } = await getAdminI18n();
  const mealRows = [
    { label: t("Breakfast"), p: r.meals.breakfast, note: t("guests who stayed last night (B&B, Half Board, Full Board)") },
    { label: t("Lunch"), p: r.meals.lunch, note: t("Full Board guests staying tonight") },
    { label: t("Dinner"), p: r.meals.dinner, note: t("Half Board and Full Board guests staying tonight") },
  ];

  return (
    <ReportFrame
      title={t("Kitchen report")}
      period={formatDate(date, locale)}
      printedBy={admin.name}
      csvHref={`/api/admin/reports/csv?report=kitchen&date=${date}`}
      controls={
        <PeriodForm>
          <label className="text-xs uppercase tracking-[0.15em] text-muted">
            {t("Date")}
            <input type="date" name="date" defaultValue={date} className={fieldClass} />
          </label>
        </PeriodForm>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 print:grid-cols-4">
        {mealRows.map((m) => (
          <Stat key={m.label} label={m.label} value={String(people(m.p))} sub={people(m.p) ? split(t, m.p) : t("nobody")} />
        ))}
        <Stat label={t("Dietary needs / allergies")} value={String(r.alerts.length)} sub={r.alerts.length ? t("see the list below") : t("none noted")} />
      </div>

      {r.alerts.length > 0 && (
        <section className="border-l-4 border-[#d03b3b] bg-[#fdf1f1] p-5 print:break-inside-avoid">
          <h3 className="text-base font-semibold text-[#0b0b0b]">⚠ {t("Dietary needs and allergies")}</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {r.alerts.map((a) => (
              <li key={a.booking.reference}>
                <strong>{a.stayName}</strong> · {a.booking.guestName} ({split(t, { adults: a.booking.adults, children: a.booking.children })}): {a.dietary}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-5 md:grid-cols-2 print:grid-cols-2">
        <Section title={t("Meals to prepare")} note={t("Number of guests")}>
          <BarList title={t("Meals to prepare")} items={mealRows.map((m) => ({ label: m.label, value: people(m.p), display: String(people(m.p)) }))} />
          <ul className="mt-4 space-y-1 text-[11px] text-[#898781]">
            {mealRows.map((m) => (
              <li key={m.label}>{m.label}: {m.note}</li>
            ))}
          </ul>
        </Section>
        <Section title={t("Guests tonight by meal plan")}>
          <Donut
            title={t("Guests tonight by meal plan")}
            centerValue={String(people(r.guestsTonight))}
            centerLabel={t("guests tonight")}
            parts={r.byPlan.map((p, i) => ({ label: t(p.label), value: p.guests, color: seriesColors[i], display: String(p.guests) }))}
          />
        </Section>
      </div>

      <Section title={t("Rooms")} note={t("✓ = this meal is included for the room today")}>
        <Table
          head={[t("Room / villa"), t("Guest"), t("Guests"), t("Meal plan"), t("Breakfast"), t("Lunch"), t("Dinner"), t("Notes")]}
          align={["left", "left", "left", "left", "left", "left", "left", "left"]}
          empty={t("No guests today.")}
          rows={r.rows.map((x) => [
            <span key="s" className="font-medium">{x.stayName}</span>,
            <span key="g">
              {x.booking.guestName}
              {(x.arriving || x.leaving) && <span className="block text-[11px] text-[#898781]">{x.arriving ? t("Arrives today") : t("Leaves today")}</span>}
            </span>,
            split(t, { adults: x.booking.adults, children: x.booking.children }),
            t(mealPlanLabels[x.booking.mealPlan]),
            x.breakfast ? "✓" : "",
            x.lunch ? "✓" : "",
            x.dinner ? "✓" : "",
            <span key="n" className="text-[12px]">
              {x.dietary && <span className={x.allergy ? "font-semibold text-[#b42318]" : ""}>{x.dietary}</span>}
              {x.booking.extras.length > 0 && <span className="block text-[#52514e]">{t("Extras:")} {x.booking.extras.join(", ")}</span>}
            </span>,
          ])}
        />
      </Section>
    </ReportFrame>
  );
}
