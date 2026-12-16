import type { Metadata } from "next";
import { getGoogleRating, getReviews, getStays } from "@/lib/site-content";
import { summarizeReviews, withOverallRating } from "@/lib/reviews";
import { site } from "@/lib/site";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import RatingSummary from "@/components/reviews/RatingSummary";
import ReviewList from "@/components/reviews/ReviewList";
import { getSiteT } from "@/lib/i18n/site-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteT();
  return { title: t("Guest Reviews"), description: t("What guests say about their stay at {name}, a tea garden hotel in Pitigala.", { name: site.name }) };
}

// Refresh every 5 minutes so newly approved reviews appear (approving also refreshes it straight away).
export const revalidate = 300;

export default async function ReviewsPage() {
  const [reviews, stays, googleRating, t] = await Promise.all([getReviews(), getStays(), getGoogleRating(), getSiteT()]);
  const summary = withOverallRating(summarizeReviews(reviews), googleRating);
  const stayNames = Object.fromEntries(stays.map((s) => [s.slug, s.name]));

  return (
    <>
      <PageHero
        eyebrow={t("Guest Reviews")}
        title={t("Kind words from our guests")}
        intro={t("Honest reviews from travellers who stayed with us. Every review is read by our team before it's published.")}
        image="/images/stays/villa-living-dining.jpg"
      />

      <section className="py-20">
        <Container>
          <RatingSummary summary={summary} />
          <div className="mt-12 flex flex-wrap gap-4">
            <Button href="/reviews/write">{t("Write a review")}</Button>
            <Button href="/reviews/write?type=feedback" variant="outline">{t("Send private feedback")}</Button>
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
          <p className="eyebrow">{t("Also find us on")}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <Button href={site.googleReview} variant="dark">{t("Google Reviews")}</Button>
          </div>
        </Container>
      </section>
    </>
  );
}
