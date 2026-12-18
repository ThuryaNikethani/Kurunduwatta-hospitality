"use client";

import type { Review } from "@/lib/types";
import { site } from "@/lib/site";
import Stars from "./Stars";
import { localDate } from "@/lib/i18n/dates";
import { useSiteT } from "@/components/i18n/SiteLanguage";

// "2026-08" -> "Aug 2026"; "2020" (year only) stays "2020"
function formatMonth(yearMonth: string, locale: string) {
  if (/^\d{4}$/.test(yearMonth)) return yearMonth;
  const date = new Date(`${yearMonth}-01T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? yearMonth
    : localDate(date, locale, { month: "short", year: "numeric", timeZone: "UTC" });
}

export default function ReviewCard({ review, stayName }: { review: Review; stayName: string | null }) {
  const { t, locale } = useSiteT();
  return (
    <article className="rounded-2xl border border-forest/10 bg-cream p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Stars rating={review.rating} />
        <p className="text-xs uppercase tracking-[0.15em] text-muted">{t("Stayed {date}", { date: formatMonth(review.stayedOn, locale) })}</p>
      </div>
      <h3 className="mt-4 font-display text-2xl">{review.title}</h3>
      <p className="mt-3 leading-relaxed text-muted">{review.text}</p>
      <p className="mt-6 text-sm">
        <span className="font-medium">{review.author}</span>
        <span className="text-muted"> · {review.origin}{review.tripType ? ` · ${t(review.tripType)}` : ""}{stayName ? ` · ${stayName}` : ""}</span>
      </p>
      {review.reply && (
        <div className="mt-6 border-s-2 border-leaf-deep bg-mist/60 px-5 py-4 text-sm">
          <p className="eyebrow">{t("Reply from {name}", { name: site.name })}</p>
          <p className="mt-2 text-muted">{review.reply}</p>
        </div>
      )}
    </article>
  );
}
