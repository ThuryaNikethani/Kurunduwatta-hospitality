"use client";

// Shared form building blocks for the booking flow.
import { useT } from "@/components/i18n/I18nContext";

export const inputClass =
  "mt-2 w-full border-b border-forest/25 bg-transparent py-2 outline-none transition-colors focus:border-leaf-deep";

export function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="eyebrow">{label}</span>
      {children}
    </label>
  );
}

export function Counter({
  label,
  hint,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const { t } = useT();
  const button = "h-10 w-10 border border-forest/25 text-lg transition-colors hover:border-leaf-deep disabled:opacity-30";
  return (
    <div className="flex items-center justify-between gap-4 border-b border-forest/10 py-4">
      <div>
        <p className="font-medium">{label}</p>
        <p className="text-sm text-muted">{hint}</p>
      </div>
      <div className="flex items-center gap-4">
        <button type="button" className={button} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`${t("Fewer")}: ${label}`}>
          −
        </button>
        <span className="w-6 text-center text-lg" aria-live="polite">{value}</span>
        <button type="button" className={button} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`${t("More")}: ${label}`}>
          +
        </button>
      </div>
    </div>
  );
}

export function StepActions({
  onBack,
  nextLabel,
  nextDisabled,
  busy,
}: {
  onBack?: () => void;
  nextLabel: string;
  nextDisabled?: boolean;
  busy?: boolean;
}) {
  const { t } = useT();
  return (
    <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
      {onBack ? (
        <button type="button" onClick={onBack} className="text-sm font-medium text-muted underline underline-offset-4 hover:text-forest">
          <span className="inline-block rtl:rotate-180">←</span> {t("Back")}
        </button>
      ) : (
        <span />
      )}
      <button
        type="submit"
        disabled={nextDisabled || busy}
        className="rounded-full bg-amber px-10 py-4 text-[0.95rem] font-medium text-forest transition-colors hover:bg-amber-light disabled:cursor-not-allowed disabled:opacity-40"
      >
        {busy ? t("Please wait…") : nextLabel}
      </button>
    </div>
  );
}

export function ErrorMessage({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-6 border-s-2 border-amber-deep bg-amber/10 px-4 py-3 text-sm">
      {message}
    </p>
  );
}
