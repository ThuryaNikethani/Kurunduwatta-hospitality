import type { Metadata } from "next";
import { getExperiences } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import ExperienceCard from "@/components/sections/ExperienceCard";
import BookingCTA from "@/components/sections/BookingCTA";

export const metadata: Metadata = {
  title: "Experiences",
  description: "Free Athukorala Tea Factory visits, High Tea, kayaking, swan boat and solar party boat rides, horse riding, ATV rides, rifle shooting, badminton, tennis and pool at Kurunduwatta Villa & Cottages.",
};

export default async function ExperiencesPage() {
  const experiences = await getExperiences();

  return (
    <>
      <PageHero
        eyebrow="Experiences"
        title="Things to do"
        image="/images/gallery/kayaking-lake.jpg"
        imagePosition="object-[50%_25%]"
        intro="From the tea factory visit to kayaking, swan boat and solar party boat rides, horse riding, ATV rides, rifle shooting, badminton, tennis and pool. All activities are coordinated through Reception."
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
