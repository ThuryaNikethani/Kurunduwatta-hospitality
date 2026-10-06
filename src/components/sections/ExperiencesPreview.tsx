import { getExperiences } from "@/lib/cms";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/motion/Reveal";
import Button from "@/components/ui/Button";
import ExperienceCard from "./ExperienceCard";

export default async function ExperiencesPreview() {
  const experiences = await getExperiences();

  return (
    <section className="bg-stone/40 py-32">
      <Container>
        <SectionHeading eyebrow="Experiences" title="Discover Pitigala" intro="Tea country, rainforest and village life." />
        <div className="grid gap-10 md:grid-cols-3">
          {experiences.map((experience) => (
            <Reveal key={experience.slug}>
              <ExperienceCard experience={experience} />
            </Reveal>
          ))}
        </div>
        <div className="mt-16">
          <Button href="/experiences" variant="outline">All experiences</Button>
        </div>
      </Container>
    </section>
  );
}
