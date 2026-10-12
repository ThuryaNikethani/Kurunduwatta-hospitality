import type { ReviewSummary } from "@/lib/reviews";
import Stars from "./Stars";

// Overall score, star distribution and category averages.
export default function RatingSummary({ summary }: { summary: ReviewSummary }) {
  return (
    <div className="grid gap-12 md:grid-cols-[auto_1fr_1fr] md:items-center">
      <div>
        <p className="font-display text-8xl leading-none">{summary.average.toFixed(1)}</p>
        <Stars rating={summary.average} className="mt-3 text-2xl" />
        <p className="mt-2 text-sm text-muted">Based on {summary.count} Google reviews</p>
      </div>

      <ul className="space-y-2">
        {summary.distribution.map(({ stars, count }) => (
          <li key={stars} className="flex items-center gap-3 text-sm">
            <span className="w-14 text-muted">{stars} star{stars === 1 ? "" : "s"}</span>
            <span className="h-2 flex-1 bg-forest/10">
              <span className="block h-full bg-amber" style={{ width: `${summary.count ? (count / summary.count) * 100 : 0}%` }} />
            </span>
            <span className="w-6 text-right text-muted">{count}</span>
          </li>
        ))}
      </ul>

      <ul className="space-y-2">
        {summary.categories.map((c) => (
          <li key={c.key} className="flex items-center gap-3 text-sm">
            <span className="w-20 text-muted">{c.label}</span>
            <span className="h-2 flex-1 bg-forest/10">
              <span className="block h-full bg-leaf-deep" style={{ width: `${(c.average / 5) * 100}%` }} />
            </span>
            <span className="w-8 text-right">{c.average.toFixed(1)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
