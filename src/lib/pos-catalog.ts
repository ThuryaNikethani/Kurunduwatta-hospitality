// The price list for guest orders (server only): the website's own prices - the restaurant
// menu, the activities and the extras - so a change on the website changes the bill too.
import { getExperiences, getExtras, getMenu } from "./cms";
import type { PosItem } from "./pos";
import { withOption } from "./experience-options";

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

const cents = (usd: string) => Math.round(Number(usd) * 100);

// One menu line can hold several prices:
//   "USD 12.00"                                       -> one item
//   "3 options: USD 12.00 / 14.00 / 15.00 per person" -> Option 1, 2, 3
//   "Continental USD 15.00 · Full English USD 18.00"  -> one item for each
export function menuPrices(name: string, description: string): { name: string; priceCents: number }[] {
  const options = description.match(/(\d+)\s+options?:\s*USD\s*([\d.]+(?:\s*\/\s*[\d.]+)+)/i);
  if (options) {
    return options[2].split("/").map((p, i) => ({ name: `${name} (option ${i + 1})`, priceCents: cents(p.trim()) }));
  }
  const parts = description
    .split("·")
    .map((s) => s.trim())
    .filter((s) => /USD\s*[\d.]+/i.test(s));
  if (parts.length === 1) return [{ name, priceCents: cents(parts[0].match(/USD\s*([\d.]+)/i)![1]) }];
  return parts.map((part) => {
    const m = part.match(/^(.*?)\s*:?\s*USD\s*([\d.]+)/i)!;
    const label = m[1].replace(/[:\s]+$/, "").trim();
    return { name: label ? `${name}: ${label}` : name, priceCents: cents(m[2]) };
  });
}

export async function posCatalog(): Promise<PosItem[]> {
  const [menu, experiences, extras] = await Promise.all([getMenu(), getExperiences(), getExtras()]);
  const items: PosItem[] = [];

  for (const section of menu) {
    for (const dish of section.items) {
      const prices = menuPrices(dish.name, dish.description);
      const perPerson = /per person/i.test(dish.description);
      prices.forEach((p, i) => {
        if (!(p.priceCents > 0)) return;
        items.push({
          id: `menu:${slug(dish.name)}${prices.length > 1 ? `-${i + 1}` : ""}`,
          name: p.name,
          category: section.category,
          priceCents: p.priceCents,
          unit: perPerson ? "person" : null,
          image: dish.image,
        });
      });
    }
  }
  for (const e of experiences) {
    // an activity with price options is on the list once per option: "Swan Boat (30 min)"
    if (e.options?.length) {
      e.options.forEach((_, i) => {
        const o = withOption(e, i);
        if (!(o.priceFrom > 0)) return;
        items.push({
          id: `exp:${e.slug}:${i}`,
          name: o.title,
          category: "Activities",
          priceCents: Math.round(o.priceFrom * 100),
          unit: e.perUnit ?? "person",
          image: e.image?.src,
          ...(e.freeOnFullBoard ? { freeOnFullBoard: true } : {}),
        });
      });
      continue;
    }
    if (e.priceFrom > 0) {
      items.push({
        id: `exp:${e.slug}`,
        name: e.title,
        category: "Activities",
        priceCents: Math.round(e.priceFrom * 100),
        unit: e.perUnit ?? "person",
        image: e.image?.src,
        ...(e.freeOnFullBoard ? { freeOnFullBoard: true } : {}),
      });
    }
  }
  for (const x of extras) {
    if (x.price > 0) {
      items.push({
        id: `extra:${x.id}`,
        name: x.name,
        // e.g. the cooking service for the guest's own groceries, ordered per meal
        category: x.unit === "person-meal" ? "Cooking service" : "Extras & facilities",
        priceCents: Math.round(x.price * 100),
        unit: x.unit === "person-night" ? "person / day" : x.unit === "person-meal" ? "person / meal" : null,
        ...(x.freeOnFullBoard ? { freeOnFullBoard: true } : {}),
      });
    }
  }
  return items;
}
