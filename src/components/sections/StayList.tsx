"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Stay } from "@/lib/types";
import StayCard from "./StayCard";
import { useSiteT } from "@/components/i18n/SiteLanguage";

const types = [
  { value: "all", label: "All", match: () => true },
  { value: "full-villa", label: "Full villa", match: (s: Stay) => s.category === "villa" },
  { value: "villa-rooms", label: "Villa rooms", match: (s: Stay) => s.category === "room" || s.category === "suite" },
  { value: "cottages", label: "Cottages", match: (s: Stay) => s.category === "cottage" },
] as const;

// Recommended order: the full villa, then villa rooms, then the cottages (01 to 04).
const group: Record<Stay["category"], number> = { villa: 0, suite: 1, room: 1, cottage: 2 };

const sorts = {
  recommended: (a: Stay, b: Stay) => group[a.category] - group[b.category] || (a.category === "cottage" ? a.name.localeCompare(b.name) : 0),
  "price-low": (a: Stay, b: Stay) => a.priceFrom - b.priceFrom,
  "price-high": (a: Stay, b: Stay) => b.priceFrom - a.priceFrom,
};

// Stay page list with type, guests and price filters.
export default function StayList({ stays }: { stays: Stay[] }) {
  const { t: tr } = useSiteT();
  const [type, setType] = useState<(typeof types)[number]["value"]>("all");
  const [guests, setGuests] = useState(0); // 0 = any
  const [sort, setSort] = useState<keyof typeof sorts>("recommended");

  const matchType = types.find((t) => t.value === type)!.match;
  const shown = stays.filter((s) => matchType(s) && s.guests >= guests).sort(sorts[sort]);
  const select = "border-b border-forest/25 bg-transparent py-1 outline-none focus:border-leaf-deep";

  return (
    <div>
      <div className="mb-12 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2 text-sm" role="group" aria-label={tr("Type of stay")}>
          {types.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setType(t.value)}
              aria-pressed={type === t.value}
              className={`rounded-full border px-4 py-2 transition-colors ${
                type === t.value ? "border-forest bg-forest text-cream" : "border-forest/20 text-muted hover:border-forest/50"
              }`}
            >
              {tr(t.label)}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm">
          <label className="flex items-center gap-3">
            <span className="text-muted">{tr("Guests")}</span>
            <select value={guests} onChange={(e) => setGuests(Number(e.target.value))} className={select}>
              <option value={0}>{tr("Any")}</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  {n}
                  {n === 8 ? "" : "+"}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-3">
            <span className="text-muted">{tr("Sort")}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof sorts)} className={select}>
              <option value="recommended">{tr("Recommended")}</option>
              <option value="price-low">{tr("Price: low to high")}</option>
              <option value="price-high">{tr("Price: high to low")}</option>
            </select>
          </label>
        </div>
      </div>

      <p className="mb-8 text-sm text-muted" aria-live="polite">
        {tr("Showing {shown} of {total}", { shown: shown.length, total: stays.length })}
      </p>

      {shown.length ? (
        <motion.div layout className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {shown.map((stay) => (
              <motion.div
                layout
                key={stay.slug}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="h-full"
              >
                <StayCard stay={stay} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <div className="rounded-2xl border border-forest/15 bg-mist/50 p-10 text-center">
          <p className="font-display text-2xl">{tr("No single room or cottage fits {guests} guests.", { guests })}</p>
          <p className="mt-2 text-muted">
            {tr("For larger groups, book the Full Villa or contact us to combine villa rooms and cottages.")}
          </p>
          <button type="button" onClick={() => { setGuests(0); setType("all"); }} className="mt-6 text-sm font-medium text-leaf-deep underline underline-offset-4 hover:text-amber-deep">
            {tr("Show all stays")}
          </button>
        </div>
      )}
    </div>
  );
}
