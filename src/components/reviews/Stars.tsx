"use client";

import { useT } from "@/components/i18n/I18nContext";

// Read-only star rating. Partial ratings fill the last star partly (e.g. 4.7 = 4 full + 70% star).
export default function Stars({ rating, className = "text-base" }: { rating: number; className?: string }) {
  const { t } = useT();
  return (
    <span className={`inline-flex gap-0.5 ${className}`} role="img" aria-label={t("{rating} out of 5 stars", { rating })}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = Math.min(1, Math.max(0, rating - (n - 1)));
        return (
          <span key={n} aria-hidden className="relative inline-block text-forest/20">
            ★
            <span className="absolute inset-0 overflow-hidden text-amber" style={{ width: `${fill * 100}%` }}>
              ★
            </span>
          </span>
        );
      })}
    </span>
  );
}
