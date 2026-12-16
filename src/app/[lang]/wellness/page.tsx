import type { Metadata } from "next";
import { getSiteT } from "@/lib/i18n/site-server";
import { getTreatments } from "@/lib/site-content";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import PlannedSections from "@/components/ui/PlannedSections";
import BookingCTA from "@/components/sections/BookingCTA";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteT();
  return {
    title: t("Wellness"),
    description: t("Spa & Ayurveda, swimming pool, gym, tennis, badminton and billiards at Kurunduwatta Villa & Cottages."),
  };
}

export default async function WellnessPage() {
  const [treatments, t] = await Promise.all([getTreatments(), getSiteT()]);

  return (
    <>
      <PageHero
        eyebrow={t("Wellness")}
        title={t("Spa, Ayurveda & fitness")}
        image="/images/gallery/swimming-pool-mountain-view.jpg"
        intro={t("Unwind with traditional Ayurvedic treatments, cool off in the pool or stay active in the tea garden. The gym, billiards and tennis court are complimentary for Full Board guests.")}
      />
      <PlannedSections
        sections={[
          {
            title: t("Spa & Ayurveda"),
            note: t("Relax with traditional Ayurvedic treatments and herbal oils in the calm of the tea garden."),
            src: "/images/gallery/spa-massage.jpg",
          },
          {
            title: t("Swimming Pool"),
            note: t("Cool off in the swimming pool, surrounded by the tea garden."),
            src: "/images/gallery/swimming-pool-mountain-view.jpg",
          },
          {
            title: t("Gym"),
            note: t("Free of charge for Full Board guests; USD 6 per person per day for Room Only, Bed & Breakfast and Half Board guests."),
            src: "/images/gallery/gym.jpg",
          },
          {
            title: t("Tennis, Badminton & Billiards"),
            note: t("Tennis court, badminton and a pool table. Book your time through Reception."),
            src: "/images/gallery/tennis-court-play.jpg",
          },
        ]}
      />

      <section className="bg-mist py-24">
        <Container>
          <p className="eyebrow mb-4">{t("Treatments & rates")}</p>
          <h2 className="mb-16 font-display text-5xl">{t("Spa menu & facility rates")}</h2>
          <div className="grid gap-5 md:grid-cols-2">
            {treatments.map((treatment) => (
              <Reveal key={treatment.name} className="rounded-2xl border border-forest/10 bg-cream p-8">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-display text-3xl">{treatment.name}</h3>
                  <p className="text-amber-deep">{treatment.price}</p>
                </div>
                <p className="mt-2 text-sm uppercase tracking-[0.15em] text-muted">{treatment.duration}</p>
                <p className="mt-4 text-muted">{treatment.description}</p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>
      <BookingCTA />
    </>
  );
}
