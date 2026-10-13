import type { MealPlan, Stay } from "@/lib/types";
import { SERVICE_CHARGE_RATE, formatPrice, mealPlanLabels, type Quote } from "@/lib/pricing";
import { formatDate } from "./format";

// Live price summary shown beside every step of the booking flow.
export default function BookingSummary({
  checkIn,
  checkOut,
  adults,
  childCount,
  stay,
  quote,
  mealPlan,
}: {
  checkIn: string;
  checkOut: string;
  adults: number;
  childCount: number;
  stay: Stay | null;
  quote: Quote | null;
  mealPlan: MealPlan;
}) {
  const guests = `${adults} adult${adults === 1 ? "" : "s"}${childCount ? `, ${childCount} child${childCount === 1 ? "" : "ren"}` : ""}`;

  return (
    <aside className="theme-dark h-fit bg-forest p-8 text-cream lg:sticky lg:top-28">
      <p className="eyebrow">Your stay</p>
      <p className="mt-3 font-display text-3xl">{stay ? stay.name : "Choose your room"}</p>

      <dl className="mt-6 space-y-3 border-t border-cream/10 pt-6 text-sm">
        <Row label="Check-in" value={checkIn ? formatDate(checkIn) : "Not selected"} />
        <Row label="Check-out" value={checkOut ? formatDate(checkOut) : "Not selected"} />
        <Row label="Guests" value={guests} />
        <Row label="Meal plan" value={mealPlanLabels[mealPlan]} />
        {quote && <Row label="Nights" value={String(quote.nights)} />}
      </dl>

      {stay && quote && (
        <dl className="mt-6 space-y-3 border-t border-cream/10 pt-6 text-sm">
          <Row label={quote.roomLabel} value={formatPrice(quote.roomTotal)} />
          {quote.discount > 0 && <Row label={quote.discountLabel ?? "Discount"} value={`−${formatPrice(quote.discount)}`} highlight />}
          {quote.lines.map((line) => (
            <Row key={line.label} label={line.label} value={formatPrice(line.amount)} />
          ))}
          <Row label={`Service charge & taxes (${SERVICE_CHARGE_RATE * 100}%)`} value={formatPrice(quote.serviceCharge)} />
          <div className="flex items-baseline justify-between border-t border-cream/10 pt-4">
            <dt className="eyebrow">Total</dt>
            <dd className="font-display text-4xl text-amber">{formatPrice(quote.total)}</dd>
          </div>
          {quote.offerNote && <p className="text-xs text-cream/60">{quote.offerNote}</p>}
        </dl>
      )}

      <ul className="mt-8 space-y-2 border-t border-cream/10 pt-6 text-xs text-cream/60">
        <li>✓ {mealPlanLabels[mealPlan]} rates</li>
        <li>✓ 50% advance confirms your booking</li>
        <li>✓ Free Tea Factory visit &amp; tea tasting</li>
      </ul>
    </aside>
  );
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-cream/60">{label}</dt>
      <dd className={`text-right ${highlight ? "text-leaf" : ""}`}>{value}</dd>
    </div>
  );
}
