import Link from "next/link";
import { getGoogleRating, getHomepage, getReviews } from "@/lib/site-content";
import { summarizeReviews, withOverallRating } from "@/lib/reviews";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Carousel from "@/components/ui/Carousel";
import MoreLink from "@/components/ui/MoreLink";
import Stars from "@/components/reviews/Stars";
import { getSiteT } from "@/lib/i18n/site-server";

export default async function Testimonials() {
  const [reviews, googleRating, { headings }, tr] = await Promise.all([getReviews(), getGoogleRating(), getHomepage(), getSiteT()]);
  const summary = withOverallRating(summarizeReviews(reviews), googleRating);
  const featured = reviews.filter((r) => r.rating === 5).slice(0, 6);

  return (
    <section className="bg-mist py-20 md:py-24">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading {...headings.reviews} />
          <div className="mb-12 text-end">
            <p className="font-display text-5xl">{summary.average.toFixed(1)}</p>
            <Stars rating={summary.average} />
            <p className="text-sm text-muted">{tr("{count} Google reviews", { count: summary.count })}</p>
          </div>
        </div>
        <Carousel
          label={tr("Guest reviews")}
          footer={
            <div className="flex flex-wrap items-center gap-6">
              <MoreLink href="/reviews">{tr("Read all reviews")}</MoreLink>
              <Link href="/reviews/write" className="rounded-full bg-forest px-5 py-2 text-sm font-medium text-cream hover:bg-moss">{tr("Write a review")}</Link>
            </div>
          }
        >
          {featured.map((t) => (
            <figure key={t.id} className="flex h-full flex-col rounded-2xl bg-cream p-7">
              <Stars rating={t.rating} />
              <blockquote className="mt-5 line-clamp-5 flex-1 font-display text-xl leading-snug">&ldquo;{t.text}&rdquo;</blockquote>
              <figcaption className="mt-6 text-xs uppercase tracking-[0.2em] text-muted">
                {t.author} · {t.origin}
              </figcaption>
            </figure>
          ))}
        </Carousel>
      </Container>
    </section>
  );
}
