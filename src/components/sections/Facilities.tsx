import { getFacilities } from "@/lib/cms";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/motion/Reveal";

export default async function Facilities() {
  const facilities = await getFacilities();

  return (
    <section className="theme-dark bg-forest py-32 text-cream">
      <Container>
        <SectionHeading eyebrow="At the villa" title="Everything you need to slow down" />
        <div className="grid gap-px bg-cream/10 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.map((f, i) => (
            <Reveal key={f.title} className="bg-forest p-10">
              <span className={`mb-6 block h-3 w-3 ${i % 2 ? "bg-amber" : "bg-leaf"}`} />
              <h3 className="font-display text-3xl">{f.title}</h3>
              <p className="mt-2 text-cream/60">{f.text}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
