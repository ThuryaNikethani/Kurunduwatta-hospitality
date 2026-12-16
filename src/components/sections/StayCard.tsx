"use client";

import Link from "next/link";
import type { Stay } from "@/lib/types";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";
import { useSiteT } from "@/components/i18n/SiteLanguage";

// Stay card: photo with the type label, name, small tags, price and a View button.
// `summary` adds the short description (inner pages; the homepage leaves it out).
export default function StayCard({ stay, summary = true }: { stay: Stay; summary?: boolean }) {
  const { t } = useSiteT();
  return (
    <Link
      href={`/stay/${stay.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-forest/10 bg-cream transition-shadow hover:shadow-xl"
    >
      <div className="relative overflow-hidden">
        <div className="transition-transform duration-700 group-hover:scale-105">
          <MediaPlaceholder
            label={stay.image.alt}
            src={stay.image.src}
            position={stay.image.position}
            className="aspect-[4/3]"
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 85vw"
          />
        </div>
        <span className="absolute start-4 top-4 rounded-full bg-cream/90 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em]">{t(stay.category)}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-2xl transition-colors group-hover:text-leaf-deep">{stay.name}</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {[t("Up to {guests} guests", { guests: stay.guests }), stay.bed, stay.view].map((tag) => (
            <span key={tag} className="rounded-full border border-forest/20 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.08em]">
              {tag}
            </span>
          ))}
        </div>
        {summary && <p className="mt-4 text-sm text-muted">{stay.summary}</p>}
        <div className="mt-auto flex items-end justify-between gap-4 pt-6">
          <p className="text-sm text-muted">
            {t("from")} <span className="block font-display text-3xl leading-none text-forest" dir="ltr">${stay.priceFrom}</span> {t("per night")}
          </p>
          <span className="rounded-full bg-amber px-5 py-2 text-sm font-medium text-forest transition-colors group-hover:bg-amber-light">{t("View")}</span>
        </div>
      </div>
    </Link>
  );
}
