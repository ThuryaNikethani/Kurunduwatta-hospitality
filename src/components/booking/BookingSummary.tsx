"use client";

import type { MealPlan, Stay } from "@/lib/types";
import { SERVICE_CHARGE_RATE, formatPrice, mealPlanLabels, type Quote } from "@/lib/pricing";
import { formatDate } from "./format";
import { useSiteT } from "@/components/i18n/SiteLanguage";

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
  const { t, locale } = useSiteT();
  const guests = [
    t(adults === 1 ? "{n} adult" : "{n} adults", { n: adults }),
    ...(childCount ? [t(childCount === 1 ? "{n} child" : "{n} children", { n: childCount })] : []),
  ].join(", ");

  return (
    <aside className="theme-dark h-fit bg-forest p-8 text-cream lg:sticky lg:top-28">
      <p className="eyebrow">{t("Your stay")}</p>
      <p className="mt-3 font-display text-3xl">{stay ? stay.name : t("Choose your room")}</p>

      <dl className="mt-6 space-y-3 border-t border-cream/10 pt-6 text-sm">
        <Row label={t("Check-in")} value={checkIn ? formatDate(checkIn, locale) : t("Not selected")} />
        <Row label={t("Check-out")} value={checkOut ? formatDate(checkOut, locale) : t("Not selected")} />
        <Row label={t("Guests")} value={guests} />
        <Row label={t("Meal plan")} value={t(mealPlanLabels[mealPlan])} />
        {quote && <Row label={t("Nights")} value={String(quote.nights)} />}
      </dl>

      {stay && quote && (
        <dl className="mt-6 space-y-3 border-t border-cream/10 pt-6 text-sm">
          <Row label={quote.roomLabel} value={formatPrice(quote.roomTotal)} />
          {quote.discount > 0 && <Row label={quote.discountLabel ?? t("Discount")} value={`−${formatPrice(quote.discount)}`} highlight />}
          {quote.lines.map((line) => (
            <Row key={line.label} label={line.label} value={formatPrice(line.amount)} />
          ))}
          <Row label={t("Service charge & taxes ({rate}%)", { rate: SERVICE_CHARGE_RATE * 100 })} value={formatPrice(quote.serviceCharge)} />
          <div className="flex items-baseline justify-between border-t border-cream/10 pt-4">
            <dt className="eyebrow">{t("Total")}</dt>
            <dd className="font-display text-4xl text-amber">{formatPrice(quote.total)}</dd>
          </div>
          {quote.offerNote && <p className="text-xs text-cream/60">{quote.offerNote}</p>}
        </dl>
      )}

      <ul className="mt-8 space-y-2 border-t border-cream/10 pt-6 text-xs text-cream/60">
        <li>✓ {t("{plan} rates", { plan: t(mealPlanLabels[mealPlan]) })}</li>
        <li>✓ {t("50% advance confirms your booking")}</li>
        <li>✓ {t("Free Tea Factory visit & tea tasting")}</li>
      </ul>
    </aside>
  );
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-cream/60">{label}</dt>
      <dd className={`text-end ${highlight ? "text-leaf" : ""}`}>{value}</dd>
    </div>
  );
}
