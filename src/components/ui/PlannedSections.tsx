import Container from "./Container";
import Reveal from "@/components/motion/Reveal";
import MediaPlaceholder from "./MediaPlaceholder";

// Page sections with a photo (or a placeholder until the photo is added) beside the text.
export default function PlannedSections({ sections }: { sections: { title: string; note: string; src?: string }[] }) {
  return (
    <Container className="space-y-20 py-20">
      {sections.map((section, i) => (
        <Reveal key={section.title} className="grid items-center gap-10 md:grid-cols-2">
          <div className={i % 2 ? "md:order-2" : ""}>
            <MediaPlaceholder label={section.title} src={section.src} className="aspect-[4/3] rounded-2xl" />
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
