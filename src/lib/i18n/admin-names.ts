// Sinhala names of what staff sell and book (server only): menu sections and dishes, activities
// (and their price options) and extras, for the till, orders and activity screens when a staff member uses the admin in Sinhala.
// They come from the website's Sinhala wording and the translations of text staff added.
// The edit forms (prices, menu) keep showing the English that staff type.
import { getExperiences, getExtras, getMenu } from "../cms";
import { siteI18nFor } from "./site-dictionaries";
import type { Dictionary } from "./translate";

// Categories the guest order list adds itself (src/lib/pos-catalog.ts)
const posCategories = ["Activities", "Extras & facilities", "Cooking service"];

export async function sinhalaContentNames(): Promise<Dictionary> {
  try {
    const [{ t }, menu, experiences, extras] = await Promise.all([siteI18nFor("si"), getMenu(), getExperiences(), getExtras()]);
    const names = new Set([
      ...posCategories,
      ...menu.flatMap((c) => [c.category, ...c.items.map((i) => i.name)]),
      ...experiences.flatMap((e) => [e.title, ...(e.options ?? []).map((o) => o.label)]),
      ...extras.map((x) => x.name),
    ]);
    return Object.fromEntries([...names].map((n) => [n, t(n)]).filter(([n, si]) => si !== n));
  } catch (error) {
    console.error("Loading Sinhala names failed", error);
    return {};
  }
}
