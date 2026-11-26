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
import { mealPlans, type Stay } from "./types";
import { mealPlanLabels } from "./pricing";
import { sriLankaToday } from "./booking";
import type { SiteContent } from "./content-store";

// Prices and offers saved in /admin/prices, over the defaults above.
async function saved(): Promise<SiteContent> {
  const { loadSiteContent } = await import("./content-store");
  return loadSiteContent();
}

const rateList = (rates: Stay["rates"], short: boolean) =>
  mealPlans.map((m) => `${short ? m : mealPlanLabels[m]} USD ${rates[m]}`).join(" · ");

// The nightly rates, written out for the {rates} spot in a room's description.
function rateText(stay: Stay) {
  if (stay.occupancyRates) return `${stay.occupancyRates.map((t) => `${t.label} (${t.guests} guests): ${rateList(t.rates, true)}`).join(". ")}.`;
  return `Nightly rates by meal plan: ${rateList(stay.rates, false)}.`;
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

export async function getExperiences() {
  const prices = (await saved()).experiences;
  return experiences.map((e) => ({ ...e, ...prices?.[e.slug] }));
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

export async function getMenu() {
  return menu;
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

export async function getExtras() {
  const prices = (await saved()).extras;
  return extras.map((e) => ({ ...e, ...prices?.[e.id] }));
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
