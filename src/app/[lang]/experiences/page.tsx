import type { Metadata } from "next";
import { getExperiences } from "@/lib/site-content";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import ExperienceCard from "@/components/sections/ExperienceCard";
import BookingCTA from "@/components/sections/BookingCTA";
import { getSiteT } from "@/lib/i18n/site-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteT();
  return {
    title: t("Experiences"),
    description: t("Free Athukorala Tea Factory visits, High Tea, kayaking, swan boat and solar party boat rides, horse riding, ATV rides, rifle shooting, badminton, tennis, pool and the gym at Kurunduwatta Villa & Cottages."),
  };
}

export default async function ExperiencesPage() {
  const [experiences, t] = await Promise.all([getExperiences(), getSiteT()]);

  return (
    <>
      <PageHero
        eyebrow={t("Experiences")}
        title={t("Things to do")}
        image="/images/gallery/kayaking-lake.jpg"
        imagePosition="object-[50%_25%]"
        intro={t("From the tea factory visit to kayaking, swan boat and solar party boat rides, horse riding, ATV rides, rifle shooting, badminton, tennis, pool and the gym. All activities are coordinated through Reception.")}
      />
      <Container className="grid gap-6 py-20 md:grid-cols-2 lg:grid-cols-3">
        {experiences.map((experience) => (
          <Reveal key={experience.slug} className="h-full">
            <ExperienceCard experience={experience} />
          </Reveal>
        ))}
      </Container>
      {/* Interactive destinations map (Mapbox) - to be added */}
      <BookingCTA />
    </>
  );
}
