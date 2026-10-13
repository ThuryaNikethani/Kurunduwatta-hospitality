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
  menu,
  offers,
  reviews,
  stats,
  stays,
  travelTimes,
  treatments,
} from "@/data/placeholder";

export async function getStays() {
  return stays;
}

export async function getStay(slug: string) {
  return stays.find((s) => s.slug === slug) ?? null;
}

export async function getExperiences() {
  return experiences;
}

export async function getExperience(slug: string) {
  return experiences.find((e) => e.slug === slug) ?? null;
}

export async function getOffers() {
  return offers;
}

export async function getGoogleRating() {
  return googleRating;
}

export async function getReviews() {
  return reviews;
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
  return travelTimes;
}

export async function getExtras() {
  return extras;
}

export async function getFaqs() {
  return faqs;
}

export async function getGallery() {
  return gallery;
}

export async function getFacilities() {
  return facilities;
}

export async function getStats() {
  return stats;
}
