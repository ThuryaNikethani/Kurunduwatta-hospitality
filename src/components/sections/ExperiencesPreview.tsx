import { getExperiences } from "@/lib/cms";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/motion/Reveal";
import Button from "@/components/ui/Button";
import ExperienceCard from "./ExperienceCard";

export default async function ExperiencesPreview() {
  const experiences = (await getExperiences()).slice(0, 3);

  return (
    <section className="bg-mist py-32">
      <Container>
        <SectionHeading
          eyebrow="Experiences"
          title="Things to do"
          intro="Visit the Athukorala Tea Factory for free, enjoy High Tea, or try kayaking, boat rides, horse riding and ATV rides."
        />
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
