// Structured data (schema.org) so Google can show the hotel's details, price
// range and star rating in search results.
import { site } from "./site";
import { getFacilities, getGoogleRating, getStays } from "./cms";

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function hotelJsonLd() {
  const [stays, rating, facilities] = await Promise.all([getStays(), getGoogleRating(), getFacilities()]);
  const prices = stays.map((s) => s.priceFrom);

  return {
    "@context": "https://schema.org",
    "@type": "Hotel",
    "@id": `${siteUrl}/#hotel`,
    name: site.name,
    description: site.tagline,
    url: siteUrl,
    logo: `${siteUrl}/icon.png`,
    image: `${siteUrl}/opengraph-image`,
    email: site.email,
    telephone: site.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Kurunduwatta No. 01",
      addressLocality: "Pitigala",
      addressCountry: "LK",
    },
    geo: { "@type": "GeoCoordinates", latitude: site.coordinates.lat, longitude: site.coordinates.lng },
    hasMap: site.googleReview,
    sameAs: [site.socials.facebook],
    checkinTime: "14:00",
    checkoutTime: "12:00",
    petsAllowed: false,
    currenciesAccepted: "USD, LKR",
    paymentAccepted: "Cash, Credit Card, Bank Transfer",
    priceRange: `USD ${Math.min(...prices)} to ${Math.max(...prices)} per night`,
    amenityFeature: facilities.map((f) => ({ "@type": "LocationFeatureSpecification", name: f.title, value: true })),
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: rating.average,
      reviewCount: rating.count,
      bestRating: 5,
    },
  };
}
