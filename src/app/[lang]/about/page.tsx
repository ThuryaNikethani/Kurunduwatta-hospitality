import type { Metadata } from "next";
import { getGoogleRating, getStats } from "@/lib/site-content";
import { site } from "@/lib/site";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import Reveal from "@/components/motion/Reveal";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";
import PlannedSections from "@/components/ui/PlannedSections";
import Stars from "@/components/reviews/Stars";
import BookingCTA from "@/components/sections/BookingCTA";
import Emphasis from "@/components/ui/Emphasis";
import { getSiteT } from "@/lib/i18n/site-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteT();
  return {
    title: t("Our Story"),
    description: t("Kurunduwatta Villa & Cottages is a unique Tea Garden Hotel in Pitigala, operated by Athukorala Group (Pvt) Ltd."),
  };
}

// What guests can expect, in the order a stay unfolds.
const promises = [
  { title: "Live among the tea", text: "Wake up in a villa room or a garden cottage, surrounded by a working tea estate." },
  { title: "Follow the leaf", text: "Visit the Athukorala Tea Factory free of charge and see Ceylon Tea made, from leaf to cup." },
  { title: "Taste Sri Lanka", text: "Traditional rice and curry, seafood curry pots, hoppers and Sri Lankan desserts from our kitchen." },
  { title: "Slow down", text: "Ayurvedic spa treatments, the swimming pool and quiet evenings in the garden." },
];

export default async function AboutPage() {
  const [stats, rating, t] = await Promise.all([getStats(), getGoogleRating(), getSiteT()]);

  return (
    <>
      <PageHero
        eyebrow={t("Our Story")}
        title={t("A unique Tea Garden Hotel")}
        image="/images/stays/full-villa-exterior-night.jpg"
        intro={t("Kurunduwatta Villa & Cottages is operated by Athukorala Group (Pvt) Ltd, offering a relaxing stay within a working tea estate and its surrounding natural beauty.")}
      />

      {/* Opening: the idea behind the hotel */}
      <section className="py-24">
        <Container className="grid items-center gap-12 md:grid-cols-2">
          <Reveal>
            <p className="eyebrow mb-4">{t("Who we are")}</p>
            <h2 className="font-display text-4xl leading-tight md:text-5xl">
              <Emphasis text={t("Where a working tea estate becomes your *home* for a while.")} className="italic text-leaf-deep" />
            </h2>
            <p className="mt-6 text-lg text-muted">
              {t("Kurunduwatta Villa is not simply a place to stay. It is a place to experience the journey of Ceylon Tea, bringing comfortable accommodation and authentic tea tourism together in one destination in Pitigala.")}
            </p>
          </Reveal>
          <Reveal>
            <MediaPlaceholder label={t("Kurunduwatta Villa")} src="/images/stays/full-villa-exterior.jpg" className="aspect-[4/3] rounded-2xl" />
          </Reveal>
        </Container>
      </section>

      {/* Key facts */}
      <section className="bg-mist py-20">
        <Container>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {stats.map((s) => (
              <Reveal key={s.label} className="rounded-xl bg-cream p-5 sm:p-8">
                <p className="font-display text-4xl text-leaf-deep sm:text-5xl">{s.value}</p>
                <p className="mt-2 text-xs uppercase tracking-[0.15em] text-muted sm:text-sm">{s.label}</p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* The story, told in four chapters */}
      <PlannedSections
        sections={[
          {
            title: t("A Tea Garden Hotel"),
            note: t("Enjoy comfortable, relaxing accommodation while surrounded by a living tea estate and the natural beauty of the tea-growing environment."),
            src: "/images/gallery/tea-pluckers.jpg",
          },
          {
            title: t("Athukorala Tea Factory"),
            note: t("Guests can visit the Athukorala Tea Factory free of charge and experience the complete tea production process, from the tea-growing environment to the manufacturing of Ceylon Tea, with tea tasting and tea products to purchase."),
            src: "/images/gallery/tea-factory.jpg",
          },
          {
            title: t("The name Kurunduwatta"),
            note: t("The name reflects our connection with the land, nature and the rich heritage of Ceylon Tea. Here, nature, tradition and warm Sri Lankan hospitality come together."),
            src: "/images/stays/garden-waterfall.jpg",
          },
          {
            title: t("Our specialty"),
            note: t("Kurunduwatta Villa is not simply a place to stay. It is a place to experience the journey of Ceylon Tea, bringing accommodation and authentic tea tourism together in one destination."),
            src: "/images/stays/villa-living-dining.jpg",
          },
        ]}
      />

      {/* What a stay feels like */}
      <section className="theme-dark bg-forest py-24 text-cream">
        <Container>
          <p className="eyebrow mb-4">{t("Your stay")}</p>
          <h2 className="mb-14 max-w-2xl font-display text-4xl md:text-5xl">{t("Four things every guest takes home")}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {promises.map((p, i) => (
              <Reveal key={p.title} className="rounded-2xl border border-cream/10 p-8">
                <p className="font-display text-5xl text-amber">0{i + 1}</p>
                <h3 className="mt-4 font-display text-2xl">{t(p.title)}</h3>
                <p className="mt-3 text-cream/70">{t(p.text)}</p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* Warm hospitality, in a guest's own words (real Google review) */}
      <section className="py-24">
        <Container className="mx-auto max-w-3xl text-center">
          <Stars rating={5} />
          <blockquote className="mt-6 font-display text-3xl leading-snug md:text-4xl">
            &ldquo;{t("Great location. Fantastic food. Super hospitality by Ivor the Caretaker. I recommend very high on all aspects.")}&rdquo;
          </blockquote>
          <p className="mt-6 text-sm uppercase tracking-[0.2em] text-muted">Charmara Dissanayake · {t("Google review")}</p>
          <p className="mt-10 text-muted">
            <Emphasis text={t("Rated *{rating}* from {count} reviews on Google", { rating: rating.average.toFixed(1), count: rating.count })} className="font-bold text-forest" />
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Button href="/reviews" variant="outline">{t("Read guest reviews")}</Button>
            <Button href="/location" variant="outline">{t("How to find us")}</Button>
          </div>
          <p className="mt-10 text-sm text-muted">{t(site.location)}</p>
        </Container>
      </section>

      <BookingCTA />
    </>
  );
}
