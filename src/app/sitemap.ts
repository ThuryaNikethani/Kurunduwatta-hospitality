import type { MetadataRoute } from "next";
import { getExperiences, getStays } from "@/lib/cms";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = [
    "", "/stay", "/experiences", "/dining", "/wellness", "/offers",
    "/gallery", "/location", "/about", "/contact", "/booking", "/reviews", "/reviews/write",
    "/privacy", "/terms",
  ];
  const stays = await getStays();
  const experiences = await getExperiences();

  return [
    ...pages.map((path) => ({ url: `${baseUrl}${path}` })),
    ...stays.map((s) => ({ url: `${baseUrl}/stay/${s.slug}` })),
    ...experiences.map((e) => ({ url: `${baseUrl}/experiences/${e.slug}` })),
  ];
}
