import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { sriLankaToday } from "@/lib/booking";
import { mealPlanLabels } from "@/lib/pricing";
import { isDate, kitchenReport } from "@/lib/reports";
import { formatDate } from "@/components/booking/format";
import ReportFrame, { PeriodForm, Section, Table, fieldClass } from "@/components/admin/reports/ReportFrame";
import { BarList, Donut, Stat, seriesColors } from "@/components/admin/reports/charts";

export const metadata: Metadata = { title: "Kitchen report", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const people = (p: { adults: number; children: number }) => p.adults + p.children;
const split = (p: { adults: number; children: number }) => `${p.adults} adult${p.adults === 1 ? "" : "s"}${p.children ? `, ${p.children} child${p.children === 1 ? "" : "ren"}` : ""}`;

// The kitchen's day: meals to prepare, guests by meal plan, and dietary needs / allergies.
export default async function KitchenReportPage({ searchParams }: Props) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const d = (await searchParams).date;
  const date = isDate(d) ? d : sriLankaToday();
  const r = await kitchenReport(date);
  const mealRows = [
    { label: "Breakfast", p: r.meals.breakfast, note: "guests who stayed last night (B&B, Half Board, Full Board)" },
    { label: "Lunch", p: r.meals.lunch, note: "Full Board guests staying tonight" },
    { label: "Dinner", p: r.meals.dinner, note: "Half Board and Full Board guests staying tonight" },
  ];

  return (
    <ReportFrame
      title="Kitchen report"
      period={formatDate(date)}
      printedBy={admin.name}
      csvHref={`/api/admin/reports/csv?report=kitchen&date=${date}`}
      controls={
        <PeriodForm>
          <label className="text-xs uppercase tracking-[0.15em] text-muted">
            Date
            <input type="date" name="date" defaultValue={date} className={fieldClass} />
          </label>
        </PeriodForm>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 print:grid-cols-4">
        {mealRows.map((m) => (
          <Stat key={m.label} label={m.label} value={String(people(m.p))} sub={people(m.p) ? split(m.p) : "nobody"} />
        ))}
        <Stat label="Dietary needs / allergies" value={String(r.alerts.length)} sub={r.alerts.length ? "see the list below" : "none noted"} />
      </div>

      {r.alerts.length > 0 && (
        <section className="border-l-4 border-[#d03b3b] bg-[#fdf1f1] p-5 print:break-inside-avoid">
          <h3 className="text-base font-semibold text-[#0b0b0b]">⚠ Dietary needs and allergies</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {r.alerts.map((a) => (
              <li key={a.booking.reference}>
                <strong>{a.stayName}</strong> · {a.booking.guestName} ({split({ adults: a.booking.adults, children: a.booking.children })}): {a.dietary}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-5 md:grid-cols-2 print:grid-cols-2">
        <Section title="Meals to prepare" note="Number of guests">
          <BarList title="Meals to prepare" items={mealRows.map((m) => ({ label: m.label, value: people(m.p), display: String(people(m.p)) }))} />
          <ul className="mt-4 space-y-1 text-[11px] text-[#898781]">
            {mealRows.map((m) => (
              <li key={m.label}>{m.label}: {m.note}</li>
            ))}
          </ul>
        </Section>
        <Section title="Guests tonight by meal plan">
          <Donut
            title="Guests tonight by meal plan"
            centerValue={String(people(r.guestsTonight))}
            centerLabel="guests tonight"
            parts={r.byPlan.map((p, i) => ({ label: p.label, value: p.guests, color: seriesColors[i], display: String(p.guests) }))}
          />
        </Section>
      </div>

      <Section title="Rooms" note="✓ = this meal is included for the room today">
        <Table
          head={["Room / villa", "Guest", "Guests", "Meal plan", "Breakfast", "Lunch", "Dinner", "Notes"]}
          align={["left", "left", "left", "left", "left", "left", "left", "left"]}
          empty="No guests today."
          rows={r.rows.map((x) => [
            <span key="s" className="font-medium">{x.stayName}</span>,
            <span key="g">
              {x.booking.guestName}
              {(x.arriving || x.leaving) && <span className="block text-[11px] text-[#898781]">{x.arriving ? "Arrives today" : "Leaves today"}</span>}
            </span>,
            split({ adults: x.booking.adults, children: x.booking.children }),
            mealPlanLabels[x.booking.mealPlan],
            x.breakfast ? "✓" : "",
            x.lunch ? "✓" : "",
            x.dinner ? "✓" : "",
            <span key="n" className="text-[12px]">
              {x.dietary && <span className={x.allergy ? "font-semibold text-[#b42318]" : ""}>{x.dietary}</span>}
              {x.booking.extras.length > 0 && <span className="block text-[#52514e]">Extras: {x.booking.extras.join(", ")}</span>}
            </span>,
          ])}
        />
      </Section>
    </ReportFrame>
  );
}
