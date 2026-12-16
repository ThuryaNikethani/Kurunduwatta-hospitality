"use client";

import { useSiteT } from "@/components/i18n/SiteLanguage";

export const steps = ["Dates & guests", "Choose your stay", "Add extras", "Your details", "Confirmation"];

// Progress bar across the top of the booking flow. Completed steps can be revisited.
export default function StepIndicator({
  current,
  onSelect,
}: {
  current: number;
  onSelect: (step: number) => void;
}) {
  const { t } = useSiteT();
  return (
    <ol className="grid grid-cols-5 gap-2 md:gap-6">
      {steps.map((step, i) => {
        const done = i < current;
        const active = i === current;
        const canGoBack = done && current < steps.length - 1;
        return (
          <li key={step}>
            <button
              type="button"
              disabled={!canGoBack}
              onClick={() => onSelect(i)}
              aria-current={active ? "step" : undefined}
              className="w-full text-start disabled:cursor-default"
            >
              <span className={`block h-1 ${done ? "bg-leaf-deep" : active ? "bg-amber" : "bg-forest/15"}`} />
              <span className="eyebrow mt-3 block whitespace-nowrap text-[0.65rem] tracking-[0.12em] sm:text-xs sm:tracking-[0.3em]">{t("Step {n}", { n: i + 1 })}</span>
              <span className={`mt-1 hidden font-display text-xl md:block ${active ? "" : "text-muted"}`}>{t(step)}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
