// Activities with a choice of price and length, e.g. Swan Boat "15 min" USD 3 or "30 min" USD 5
// (safe to import in the browser). The guest (or staff) picks one; the activity is then treated as
// that option everywhere - its price in the booking total and on the bill, its length when a time
// is booked - so the rest of the code needs nothing special for options.
import type { Experience } from "./types";

// The option chosen: its position in the list, or the first one when none (or a wrong one) is given
export function optionIndex(e: Experience, choice: unknown): number {
  const count = e.options?.length ?? 0;
  return typeof choice === "number" && Number.isInteger(choice) && choice >= 0 && choice < count ? choice : 0;
}

// The activity as the chosen option: "Swan Boat (30 min)", USD 5, 30 minutes. Without options: unchanged.
export function withOption(e: Experience, choice?: unknown): Experience {
  const option = e.options?.[optionIndex(e, choice)];
  if (!option) return e;
  return {
    ...e,
    title: `${e.title} (${option.label})`,
    priceFrom: option.price,
    // a length only counts for activities booked for a time
    ...(option.minutes && e.slotMinutes ? { slotMinutes: option.minutes } : {}),
    options: undefined,
  };
}

// Every chosen activity as its chosen option. choices: option position by activity slug.
export const withOptions = (list: Experience[], choices?: Record<string, unknown>) =>
  list.map((e) => withOption(e, choices && typeof choices === "object" ? choices[e.slug] : undefined));

// The lengths an activity can be booked for (its own and its options')
export const lengthsOf = (e: Experience) => [...new Set([e.slotMinutes ?? 0, ...(e.options ?? []).map((o) => o.minutes ?? e.slotMinutes ?? 0)])].filter((m) => m > 0);
