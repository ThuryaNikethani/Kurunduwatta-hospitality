import type { Metadata } from "next";
import { getExperiences } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import ExperienceCard from "@/components/sections/ExperienceCard";
import BookingCTA from "@/components/sections/BookingCTA";

export const metadata: Metadata = {
  title: "Experiences",
  description: "Free Athukorala Tea Factory visits, High Tea, kayaking, boat rides, horse riding and ATV rides at Kurunduwatta Villa & Cottages.",
};

export default async function ExperiencesPage() {
  const experiences = await getExperiences();

  return (
    <>
      <PageHero
        eyebrow="Experiences"
        title="Things to do"
        intro="From the tea factory visit to kayaking, boat rides, horse riding and ATV rides — all activities are coordinated through Reception."
      />
      <Container className="grid gap-x-10 gap-y-16 py-24 md:grid-cols-2 lg:grid-cols-3">
        {experiences.map((experience) => (
          <Reveal key={experience.slug}>
            <ExperienceCard experience={experience} />
          </Reveal>
        ))}
      </Container>
      {/* Interactive destinations map (Mapbox) - to be added */}
      <BookingCTA />
    </>
  );
}
