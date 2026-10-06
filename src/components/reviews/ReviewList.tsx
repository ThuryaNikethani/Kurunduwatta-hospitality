"use client";

import { useState } from "react";
import { tripTypes, type Review } from "@/lib/types";
import ReviewCard from "./ReviewCard";

const sorts = {
  newest: (a: Review, b: Review) => b.stayedOn.localeCompare(a.stayedOn),
  highest: (a: Review, b: Review) => b.rating - a.rating,
  lowest: (a: Review, b: Review) => a.rating - b.rating,
};

// Review list with trip-type filter and sorting.
export default function ReviewList({ reviews, stayNames }: { reviews: Review[]; stayNames: Record<string, string> }) {
  const [trip, setTrip] = useState<string>("All");
  const [sort, setSort] = useState<keyof typeof sorts>("newest");

  const shown = reviews.filter((r) => trip === "All" || r.tripType === trip).sort(sorts[sort]);

  return (
    <div>
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2 text-xs uppercase tracking-[0.2em]">
          {["All", ...tripTypes].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTrip(t)}
              aria-pressed={trip === t}
              className={`border px-4 py-2 transition-colors ${
                trip === t ? "border-forest bg-forest text-cream" : "border-forest/20 text-muted hover:border-forest/50"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-3 text-sm">
          <span className="text-muted">Sort by</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof sorts)} className="border-b border-forest/25 bg-transparent py-1 outline-none">
            <option value="newest">Newest</option>
            <option value="highest">Highest rated</option>
            <option value="lowest">Lowest rated</option>
          </select>
        </label>
      </div>

      {shown.length ? (
        <div className="grid gap-6 md:grid-cols-2">
          {shown.map((review) => (
            <ReviewCard key={review.id} review={review} stayName={review.staySlug ? stayNames[review.staySlug] ?? null : null} />
          ))}
        </div>
      ) : (
        <p className="py-12 text-center text-muted">No {trip.toLowerCase()} reviews yet.</p>
      )}
    </div>
  );
}
