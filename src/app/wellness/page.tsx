import type { Metadata } from "next";
import { getTreatments } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import PlannedSections from "@/components/ui/PlannedSections";
import BookingCTA from "@/components/sections/BookingCTA";

export const metadata: Metadata = {
  title: "Wellness",
  description: "Ayurveda, yoga and a tea-garden infinity pool at Kurunduwatta Villa.",
};

export default async function WellnessPage() {
  const treatments = await getTreatments();

  return (
    <>
      <PageHero
        eyebrow="Wellness"
        title="Ayurveda in the hills"
        intro="Slow down to the rhythm of the estate with ancient Ayurvedic rituals, morning yoga and long afternoons by the pool."
      />
      <PlannedSections
        sections={[
          { title: "Ayurveda Spa", note: "Two treatment rooms open to the garden, with a resident Ayurvedic therapist and herbal oils prepared to traditional recipes." },
          { title: "Yoga & Meditation", note: "Complimentary sunrise yoga every morning on the deck overlooking the tea garden." },
          { title: "Infinity Pool", note: "A 15-metre pool on the edge of the hill, with sun loungers and a view across the tea rows." },
        ]}
      />

      <section className="bg-mist py-24">
        <Container>
          <p className="eyebrow mb-4">Treatments</p>
          <h2 className="mb-16 font-display text-5xl">Spa menu</h2>
          <div className="grid gap-px bg-forest/10 md:grid-cols-2">
            {treatments.map((t) => (
              <Reveal key={t.name} className="bg-cream p-8">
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
