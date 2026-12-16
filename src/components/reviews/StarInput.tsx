"use client";

import { useState } from "react";
import { useT } from "@/components/i18n/I18nContext";

const words = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

// Clickable 1-5 star rating, built on radio buttons so it works with keyboard and screen readers.
export default function StarInput({
  name,
  label,
  value,
  onChange,
  size = "text-3xl",
}: {
  name: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  size?: string;
}) {
  const { t } = useT();
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <legend className="sr-only">{label}</legend>
      <div className="flex" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} onMouseEnter={() => setHover(n)} className={`cursor-pointer px-0.5 leading-none ${size}`}>
            <input
              type="radio"
              name={name}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={`transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-leaf-deep ${
                n <= shown ? "text-amber" : "text-forest/20"
              }`}
            >
              ★
            </span>
            <span className="sr-only">{t(n === 1 ? "{n} star" : "{n} stars", { n })}</span>
          </label>
        ))}
      </div>
      <span className="text-sm text-muted">{words[shown] && t(words[shown])}</span>
    </fieldset>
  );
}
