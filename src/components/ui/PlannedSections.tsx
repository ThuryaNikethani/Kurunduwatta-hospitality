import Container from "./Container";
import Reveal from "@/components/motion/Reveal";
import MediaPlaceholder from "./MediaPlaceholder";

// Outline blocks for page sections whose real content will be added later.
export default function PlannedSections({ sections }: { sections: { title: string; note: string }[] }) {
  return (
    <Container className="space-y-24 py-24">
      {sections.map((section, i) => (
        <Reveal key={section.title} className="grid items-center gap-10 md:grid-cols-2">
          <div className={i % 2 ? "md:order-2" : ""}>
            <MediaPlaceholder label={section.title} />
          </div>
          <div>
            <h2 className="font-display text-4xl">{section.title}</h2>
            <p className="mt-4 text-lg text-muted">{section.note}</p>
          </div>
        </Reveal>
      ))}
    </Container>
  );
}
