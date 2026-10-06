import type { Metadata } from "next";
import { getExperiences } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import ExperienceCard from "@/components/sections/ExperienceCard";
import BookingCTA from "@/components/sections/BookingCTA";

export const metadata: Metadata = {
  title: "Experiences",
  description: "Tea plantation walks, cinnamon peeling, rainforest treks and village life around Pitigala.",
};

export default async function ExperiencesPage() {
  const experiences = await getExperiences();

  return (
    <>
      <PageHero
        eyebrow="Experiences"
        title="Discover Pitigala"
        intro="From the tea rows on our doorstep to the rainforests and beaches of the south — our team will help you plan every day of your stay."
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
