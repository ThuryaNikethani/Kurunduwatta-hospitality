import type { Metadata } from "next";
import { getTreatments } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import PlannedSections from "@/components/ui/PlannedSections";
import BookingCTA from "@/components/sections/BookingCTA";

export const metadata: Metadata = {
  title: "Wellness",
  description: "Spa & Ayurveda, swimming pool, gym, tennis, badminton and billiards at Kurunduwatta Villa & Cottages.",
};

export default async function WellnessPage() {
  const treatments = await getTreatments();

  return (
    <>
      <PageHero
        eyebrow="Wellness"
        title="Spa, Ayurveda & fitness"
        image="/images/gallery/swimming-pool-mountain-view.jpg"
        intro="Unwind with traditional Ayurvedic treatments, cool off in the pool or stay active in the tea garden. The gym, billiards and tennis court are complimentary for Full Board guests."
      />
      <PlannedSections
        sections={[
          {
            title: "Spa & Ayurveda",
            note: "Relax with traditional Ayurvedic treatments and herbal oils in the calm of the tea garden.",
            src: "/images/gallery/spa-massage.jpg",
          },
          {
            title: "Swimming Pool",
            note: "Cool off in the swimming pool, surrounded by the tea garden.",
            src: "/images/gallery/swimming-pool-mountain-view.jpg",
          },
          {
            title: "Gym",
            note: "Free of charge for Full Board guests; USD 6 per person per day for Room Only, Bed & Breakfast and Half Board guests.",
            src: "/images/gallery/gym.jpg",
          },
          {
            title: "Tennis, Badminton & Billiards",
            note: "Tennis court, badminton and a pool table. Book your time through Reception.",
            src: "/images/gallery/tennis-court-play.jpg",
          },
        ]}
      />

      <section className="bg-mist py-24">
        <Container>
          <p className="eyebrow mb-4">Treatments & rates</p>
          <h2 className="mb-16 font-display text-5xl">Spa menu & facility rates</h2>
          <div className="grid gap-5 md:grid-cols-2">
            {treatments.map((t) => (
              <Reveal key={t.name} className="rounded-2xl border border-forest/10 bg-cream p-8">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-display text-3xl">{t.name}</h3>
                  <p className="text-amber-deep">{t.price}</p>
                </div>
                <p className="mt-2 text-sm uppercase tracking-[0.15em] text-muted">{t.duration}</p>
                <p className="mt-4 text-muted">{t.description}</p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>
      <BookingCTA />
    </>
  );
}
