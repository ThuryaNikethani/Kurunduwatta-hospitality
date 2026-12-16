import type { ReviewSummary } from "@/lib/reviews";
import Stars from "./Stars";
import { getSiteT } from "@/lib/i18n/site-server";

// Overall score and star distribution (matches the Google review summary).
export default async function RatingSummary({ summary }: { summary: ReviewSummary }) {
  const t = await getSiteT();
  return (
    <div className="grid max-w-3xl gap-12 md:grid-cols-[auto_1fr] md:items-center">
      <div>
        <p className="font-display text-8xl leading-none">{summary.average.toFixed(1)}</p>
        <Stars rating={summary.average} className="mt-3 text-2xl" />
        <p className="mt-2 text-sm text-muted">{t("Based on {count} Google reviews", { count: summary.count })}</p>
      </div>

      <ul className="space-y-2">
        {summary.distribution.map(({ stars, count }) => (
          <li key={stars} className="flex items-center gap-3 text-sm">
            <span className="w-14 text-muted">{t(stars === 1 ? "{n} star" : "{n} stars", { n: stars })}</span>
            <span className="h-2 flex-1 bg-forest/10">
              <span className="block h-full bg-amber" style={{ width: `${summary.count ? (count / summary.count) * 100 : 0}%` }} />
            </span>
            <span className="w-6 text-end text-muted">{count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
