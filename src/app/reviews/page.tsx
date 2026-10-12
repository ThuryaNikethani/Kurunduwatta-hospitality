import type { Metadata } from "next";
import { getGoogleRating, getReviews, getStays } from "@/lib/cms";
import { summarizeReviews, withOverallRating } from "@/lib/reviews";
import { site } from "@/lib/site";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import RatingSummary from "@/components/reviews/RatingSummary";
import ReviewList from "@/components/reviews/ReviewList";

export const metadata: Metadata = {
  title: "Guest Reviews",
  description: `What guests say about their stay at ${site.name}, a tea garden hotel in Pitigala.`,
};

export default async function ReviewsPage() {
  const [reviews, stays, googleRating] = await Promise.all([getReviews(), getStays(), getGoogleRating()]);
  const summary = withOverallRating(summarizeReviews(reviews), googleRating);
  const stayNames = Object.fromEntries(stays.map((s) => [s.slug, s.name]));

  // Structured data so search engines can show the star rating
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Hotel",
    name: site.name,
    address: site.location,
    aggregateRating: { "@type": "AggregateRating", ratingValue: summary.average, reviewCount: summary.count, bestRating: 5 },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageHero eyebrow="Guest Reviews" title="Kind words from our guests" intro="Honest reviews from travellers who stayed with us. Every review is read by our team before it's published." />

      <section className="py-20">
        <Container>
          <RatingSummary summary={summary} />
          <div className="mt-12 flex flex-wrap gap-4">
            <Button href="/reviews/write">Write a review</Button>
            <Button href="/reviews/write?type=feedback" variant="outline">Send private feedback</Button>
          </div>
        </Container>
      </section>

      <section className="bg-mist py-20">
        <Container>
          <ReviewList reviews={reviews} stayNames={stayNames} />
        </Container>
      </section>

      <section className="py-20">
        <Container className="flex flex-col items-center text-center">
          <p className="eyebrow">Also find us on</p>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <Button href={site.googleReview} variant="dark">Google Reviews</Button>
          </div>
        </Container>
      </section>
    </>
  );
}
