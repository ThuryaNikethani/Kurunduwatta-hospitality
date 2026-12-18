// Headless CMS client.
// For now it returns local example data. Later, replace each function body
// with a fetch to the CMS API (Sanity / Contentful / Strapi) using CMS_API_URL.
import {
  destinations,
  experiences,
  extras,
  facilities,
  gallery,
  faqs,
  googleRating,
  homepage,
  menu,
  offers,
  reviews,
  stats,
  stays,
  travelTimes,
  treatments,
} from "@/data/placeholder";
import { mealPlans, type Experience, type Extra, type Stay } from "./types";
import { mealPlanLabels } from "./pricing";
import { sriLankaToday } from "./booking";
import type { ExperiencePrices, SiteContent } from "./content-store";
import { makeT, type T } from "./i18n/translate";

// Prices and offers saved in /admin/prices, over the defaults above.
async function saved(): Promise<SiteContent> {
  const { loadSiteContent } = await import("./content-store");
  return loadSiteContent();
}

const rateList = (rates: Stay["rates"], short: boolean, t: T) =>
  mealPlans.map((m) => `${short ? m : t(mealPlanLabels[m])} USD ${rates[m]}`).join(" · ");

// The nightly rates, written out for the {rates} spot in a room's description
// (in English, or in the website visitor's language with their t()).
export function rateText(stay: Stay, t: T = makeT(null)) {
  if (stay.occupancyRates)
    return `${stay.occupancyRates.map((r) => `${t("{label} ({guests} guests)", { label: t(r.label), guests: r.guests })}: ${rateList(r.rates, true, t)}`).join(". ")}.`;
  return t("Nightly rates by meal plan: {rates}.", { rates: rateList(stay.rates, false, t) });
}

function withPrices(stay: Stay, prices: SiteContent["stays"]): Stay {
  const p = prices?.[stay.slug];
  const priced: Stay = p
    ? {
        ...stay,
        rates: p.rates,
        priceFrom: p.rates.BB,
        occupancyRates: stay.occupancyRates?.map((t, i) => ({ ...t, rates: p.tiers?.[i] ?? t.rates })),
      }
    : stay;
  return { ...priced, description: priced.description.replace("{rates}", rateText(priced)) };
}

export async function getStays() {
  const prices = (await saved()).stays;
  return stays.map((stay) => withPrices(stay, prices));
}

export async function getStay(slug: string) {
  return (await getStays()).find((s) => s.slug === slug) ?? null;
}

// The booking settings staff saved for an activity: its price options and when it can be booked
// (length, how many at once, hours). Settings not saved yet keep the website's own.
function bookingSettings(p: ExperiencePrices): Partial<Experience> {
  const out: Partial<Experience> = {};
  if (p.options !== undefined) out.options = p.options.length ? p.options : undefined;
  if (p.slotMinutes !== undefined) {
    out.slotMinutes = p.slotMinutes || undefined; // 0: Reception arranges it
    out.capacity = p.slotMinutes ? p.capacity : undefined;
    out.opens = p.slotMinutes ? p.opens : undefined;
    out.closes = p.slotMinutes ? p.closes : undefined;
  }
  return out;
}

// The website's own experiences with the saved prices and text, then the ones staff added.
export async function getExperiences(): Promise<Experience[]> {
  const prices = (await saved()).experiences ?? {};
  const own = experiences.map((e) => {
    const p = prices[e.slug];
    return p ? { ...e, price: p.price, priceFrom: p.priceFrom, description: p.description, includes: p.includes, ...bookingSettings(p) } : e;
  });
  const added = Object.entries(prices)
    .filter(([slug, e]) => !experiences.some((x) => x.slug === slug) && e.title && e.image)
    .map(([slug, e]): Experience => ({
      slug,
      title: e.title!,
      summary: e.summary ?? "",
      description: e.description,
      duration: e.duration ?? "",
      price: e.price,
      priceFrom: e.priceFrom,
      ...(e.perUnit ? { perUnit: e.perUnit } : {}),
      includes: e.includes,
      image: { src: e.image!, alt: e.title! },
      ...bookingSettings(e),
    }));
  return [...own, ...added];
}

export async function getExperience(slug: string) {
  return (await getExperiences()).find((e) => e.slug === slug) ?? null;
}

export async function getOffers() {
  return (await saved()).offers ?? offers;
}

// The offer announced at the top of the site and in the homepage popup, if any.
// The browser checks the end date again, because pages are kept ready-made between visits.
export async function getFeaturedOffer() {
  const today = sriLankaToday();
  return (await getOffers()).find((o) => o.featured && (!o.featuredUntil || o.featuredUntil >= today)) ?? null;
}

export async function getGoogleRating() {
  return googleRating;
}

// Reviews approved in /admin/reviews (newest first), then the Google reviews.
// If the database can't be reached, the Google reviews are still shown.
export async function getReviews() {
  // The local database (PGlite) can't be shared by parallel build workers.
  if (process.env.NEXT_PHASE === "phase-production-build" && !process.env.DATABASE_URL) return reviews;
  try {
    const { approvedReviews } = await import("./review-store");
    return [...(await approvedReviews()), ...reviews];
  } catch (error) {
    console.error("Loading approved reviews failed", error);
    return reviews;
  }
}

// The menu as saved in /admin/menu, or the one in src/data/placeholder.ts
export async function getMenu() {
  return (await saved()).menu ?? menu;
}

export async function getTreatments() {
  return treatments;
}

export async function getDestinations() {
  return destinations;
}

export async function getTravelTimes() {
  return (await saved()).homepage?.travelTimes ?? travelTimes;
}

// The website's own extras with the saved prices, then the ones staff added.
export async function getExtras(): Promise<Extra[]> {
  const prices = (await saved()).extras ?? {};
  const own = extras.map((e) => {
    const p = prices[e.id];
    if (!p) return e;
    // "free with Full Board" as staff last saved it, if they did
    const free = p.freeOnFullBoard ?? e.freeOnFullBoard;
    const { freeOnFullBoard: _, ...rest } = e;
    return { ...rest, price: p.price, description: p.description, ...(free ? { freeOnFullBoard: true } : {}) };
  });
  const added = Object.entries(prices)
    .filter(([id, e]) => !extras.some((x) => x.id === id) && e.name && e.unit)
    .map(([id, e]): Extra => ({
      id,
      name: e.name!,
      description: e.description,
      price: e.price,
      unit: e.unit!,
      ...(e.freeOnFullBoard ? { freeOnFullBoard: true } : {}),
    }));
  return [...own, ...added];
}

export async function getFaqs() {
  return faqs;
}

export async function getGallery() {
  return gallery;
}

export async function getFacilities() {
  return (await saved()).homepage?.facilities ?? facilities;
}

export async function getStats() {
  return (await saved()).homepage?.stats ?? stats;
}

// Homepage text and photos, as saved in /admin/homepage.
export async function getHomepage() {
  return (await saved()).homepage ?? homepage;
}
