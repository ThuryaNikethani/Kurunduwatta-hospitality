// Headless CMS client.
// For now it returns local placeholder data. Later, replace each function body
// with a fetch to the CMS API (Sanity / Contentful / Strapi) using CMS_API_URL.
import { experiences, offers, stays, testimonials } from "@/data/placeholder";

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

export async function getTestimonials() {
  return testimonials;
}
