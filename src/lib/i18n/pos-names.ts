// Names on the guest order page and the bill (safe to import in the browser). Order lines keep
// the English names from the price list (src/lib/pos-catalog.ts), e.g. "Rice & Curry (option 2)",
// "Breakfast: Continental" or "Swan Boat (30 min)"; each part is looked up on its own.
import type { T } from "./translate";

export function itemName(name: string, t: T): string {
  const whole = t(name);
  if (whole !== name) return whole;
  const option = name.match(/^(.*) \(option (\d+)\)$/);
  if (option) return `${itemName(option[1], t)} (${t("option {n}", { n: option[2] })})`;
  // An activity's price option, e.g. "Swan Boat (30 min)"
  const choice = name.match(/^(.*) \(([^()]+)\)$/);
  if (choice) return `${itemName(choice[1], t)} (${t(choice[2])})`;
  const part = name.match(/^(.*?): (.*)$/);
  if (part) return `${itemName(part[1], t)}: ${itemName(part[2], t)}`;
  return name;
}

// "2 × Kayaking (per kayak)"
export const lineName = (l: { qty: number; name: string; unit?: string | null }, t: T) =>
  `${l.qty} × ${itemName(l.name, t)}${l.unit ? ` (${t(`per ${l.unit}`)})` : ""}`;
