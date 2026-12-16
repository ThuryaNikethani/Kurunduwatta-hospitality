"use client";

import type { AvailabilityResult } from "@/lib/booking";
import type { Stay } from "@/lib/types";
import { formatPrice } from "@/lib/pricing";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";
import { ErrorMessage, StepActions } from "./fields";
import { useSiteT } from "@/components/i18n/SiteLanguage";

// Step 2 - pick a room or villa from what is available for the dates.
export default function StepStay({
  stays,
  availability,
  nights,
  selected,
  error,
  onSelect,
  onBack,
  onSubmit,
}: {
  stays: Stay[];
  availability: AvailabilityResult[];
  nights: number;
  selected: string | null;
  error: string | null;
  onSelect: (slug: string) => void;
  onBack: () => void;
  onSubmit: () => void;
}) {
  const { t, messageT } = useSiteT();
  const sorted = [...stays].sort((a, b) => Number(isAvailable(b)) - Number(isAvailable(a)));

  function isAvailable(stay: Stay) {
    return availability.find((a) => a.staySlug === stay.slug)?.available ?? false;
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <h2 className="font-display text-4xl md:text-5xl">{t("Choose your stay")}</h2>
      <p className="mt-3 text-muted">{t("Prices are per night with breakfast. You can choose another meal plan in the next step.")}</p>

      <div className="mt-10 space-y-6" role="radiogroup" aria-label={t("Rooms and villas")}>
        {sorted.map((stay) => {
          const result = availability.find((a) => a.staySlug === stay.slug);
          const available = result?.available ?? false;
          const active = selected === stay.slug;
          return (
            <label
              key={stay.slug}
              className={`grid cursor-pointer gap-6 border p-4 transition-colors sm:grid-cols-[180px_1fr] ${
                active ? "border-leaf-deep bg-leaf/10" : "border-forest/15 hover:border-forest/40"
              } ${available ? "" : "cursor-not-allowed opacity-50"}`}
            >
              <input
                type="radio"
                name="stay"
                value={stay.slug}
                checked={active}
                disabled={!available}
                onChange={() => onSelect(stay.slug)}
                className="sr-only"
              />
              <MediaPlaceholder label={stay.image.alt} src={stay.image.src} className="aspect-[4/3]" sizes="180px" />
              <div className="flex flex-col">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="eyebrow">{t(stay.category)} · {t(stay.guests === 1 ? "up to {n} guest" : "up to {n} guests", { n: stay.guests })}</p>
                    <p className="mt-1 font-display text-3xl">{stay.name}</p>
                  </div>
                  <span className={`h-5 w-5 shrink-0 border-2 ${active ? "border-leaf-deep bg-leaf" : "border-forest/30"}`} aria-hidden />
                </div>
                <p className="mt-2 text-sm text-muted">{stay.summary}</p>
                <p className="mt-2 text-xs text-muted">{stay.bed} · {stay.size} · {stay.view}</p>
                <div className="mt-auto flex flex-wrap items-baseline justify-between gap-2 pt-4">
                  {available ? (
                    <>
                      <p>
                        <span className="font-display text-2xl">{formatPrice(result?.pricePerNight ?? stay.priceFrom)}</span>
                        <span className="text-sm text-muted"> / {t("night")}</span>
                      </p>
                      <p className="text-sm text-muted">
                        {t(nights === 1 ? "{price} for {n} night" : "{price} for {n} nights", { price: formatPrice((result?.pricePerNight ?? stay.priceFrom) * nights), n: nights })}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-amber-deep">{result?.reason ? messageT(result.reason) : t("Not available for your dates")}</p>
                  )}
                </div>
              </div>
            </label>
          );
        })}
      </div>

      <ErrorMessage message={error} />
      <StepActions onBack={onBack} nextLabel={t("Continue")} nextDisabled={!selected} />
    </form>
  );
}
