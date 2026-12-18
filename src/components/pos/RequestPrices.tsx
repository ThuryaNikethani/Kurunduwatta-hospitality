"use client";

import { needsPrice, type OrderLine } from "@/lib/pos";
import { useAdminT } from "@/components/admin/AdminLanguage";

export type PriceInputs = Record<string, string>; // line number -> USD typed by staff

// Staff: a price box for each thing the guest asked for that isn't on the menu (0 = free).
// Shown on orders waiting to be accepted.
export default function RequestPrices({ lines, values, onChange }: { lines: OrderLine[]; values: PriceInputs; onChange: (v: PriceInputs) => void }) {
  const { t, nameT } = useAdminT();
  if (!lines.some(needsPrice)) return null;
  return (
    <div className="mt-2 space-y-2 border-l-2 border-amber bg-amber/10 px-3 py-2">
      <p className="text-xs text-amber-deep">{t("Not on the menu - set a price before accepting (0 if it's free):")}</p>
      {lines.map((l, i) =>
        needsPrice(l) ? (
          <label key={i} className="flex items-center justify-between gap-3 text-sm">
            <span>
              {l.qty} × {nameT(l.name)}
            </span>
            <span className="flex items-center gap-1 text-xs text-muted">
              {t("USD each")}
              <input
                type="number"
                min={0}
                max={10000}
                step="0.01"
                value={values[String(i)] ?? ""}
                onChange={(e) => onChange({ ...values, [String(i)]: e.target.value })}
                placeholder="0"
                aria-label={t("Price in USD for {item}", { item: nameT(l.name) })}
                className="w-20 border border-forest/20 bg-white px-2 py-1 text-sm"
              />
            </span>
          </label>
        ) : null,
      )}
    </div>
  );
}

// The typed prices to send with Accept / Served, or a message if one is missing
export function requestPrices(lines: OrderLine[], values: PriceInputs): { prices: Record<string, number> } | { error: string } {
  const prices: Record<string, number> = {};
  for (const [i, l] of lines.entries()) {
    if (!needsPrice(l)) continue;
    const typed = (values[String(i)] ?? "").trim();
    const n = Number(typed);
    if (typed === "" || !Number.isFinite(n) || n < 0) return { error: `Enter a price in USD for "${l.name}" (0 if it's free).` };
    prices[String(i)] = n;
  }
  return { prices };
}
