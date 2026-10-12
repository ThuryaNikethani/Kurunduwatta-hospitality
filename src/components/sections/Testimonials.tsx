import { getGoogleRating, getReviews } from "@/lib/cms";
import { summarizeReviews, withOverallRating } from "@/lib/reviews";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";
import Reveal from "@/components/motion/Reveal";
import Stars from "@/components/reviews/Stars";

export default async function Testimonials() {
  const [reviews, googleRating] = await Promise.all([getReviews(), getGoogleRating()]);
  const summary = withOverallRating(summarizeReviews(reviews), googleRating);
  const featured = reviews.filter((r) => r.rating === 5).slice(0, 3);

  return (
    <section className="bg-mist py-32">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow="Guest stories" title="Kind words from our guests" />
          <div className="mb-12 text-right">
            <p className="font-display text-5xl">{summary.average.toFixed(1)}</p>
            <Stars rating={summary.average} />
            <p className="text-sm text-muted">{summary.count} Google reviews</p>
          </div>
        </div>
        <div className="grid gap-8 md:grid-cols-3">
          {featured.map((t) => (
            <Reveal key={t.id} className="flex h-full flex-col bg-cream p-10">
              <Stars rating={t.rating} />
              <blockquote className="mt-6 flex-1 font-display text-2xl leading-snug">
                &ldquo;{t.text}&rdquo;
              </blockquote>
              <p className="mt-8 text-sm uppercase tracking-[0.2em] text-muted">
                {t.author} · {t.origin}
              </p>
            </Reveal>
          ))}
        </div>
        <div className="mt-12 flex flex-wrap gap-4">
          <Button href="/reviews" variant="outline">Read all reviews</Button>
          <Button href="/reviews/write" variant="dark">Write a review</Button>
        </div>
      </Container>
    </section>
  );
}
