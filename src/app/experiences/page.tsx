import type { Metadata } from "next";
import { getExperiences } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import ExperienceCard from "@/components/sections/ExperienceCard";

export const metadata: Metadata = {
  title: "Experiences",
  description: "Tea estates, rainforest treks and village life around Pitigala.",
};

export default async function ExperiencesPage() {
  const experiences = await getExperiences();

  return (
    <>
      <PageHero eyebrow="Experiences" title="Discover Pitigala" intro="Intro to activities and nearby destinations." />
      <Container className="grid gap-12 py-24 md:grid-cols-3">
        {experiences.map((experience) => (
          <Reveal key={experience.slug}>
            <ExperienceCard experience={experience} />
          </Reveal>
        ))}
      </Container>
      {/* Interactive destinations map (Mapbox) - to be added */}
    </>
  );
}
