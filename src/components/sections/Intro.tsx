import { getStats } from "@/lib/cms";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import Button from "@/components/ui/Button";

// Welcome / brand story teaser with key facts.
export default async function Intro() {
  const stats = await getStats();

  return (
    <section className="py-32">
      <Container className="grid gap-12 md:grid-cols-2">
        <Reveal>
          <p className="eyebrow mb-4">Welcome to Kurunduwatta</p>
          <h2 className="font-display text-4xl leading-tight md:text-6xl">
            Not simply a place to stay, but a place to experience the journey of <span className="italic text-leaf-deep">Ceylon Tea</span>.
          </h2>
        </Reveal>
        <Reveal className="self-end">
          <p className="text-lg text-muted">
            Kurunduwatta Villa &amp; Cottages is a unique Tea Garden Hotel operated by Athukorala Group
            (Pvt) Ltd. Relax in comfortable accommodation surrounded by a working tea estate, then visit
            the Athukorala Tea Factory free of charge to see the complete tea production process.
          </p>
          <div className="mt-8">
            <Button href="/about" variant="outline">Our story</Button>
          </div>
        </Reveal>
      </Container>

      <Container className="mt-24">
        <div className="grid grid-cols-2 gap-px bg-forest/10 md:grid-cols-4">
          {stats.map((s) => (
            <Reveal key={s.label} className="bg-cream p-5 sm:p-8">
              <p className="font-display text-4xl text-leaf-deep sm:text-5xl">{s.value}</p>
              <p className="mt-2 text-xs uppercase tracking-[0.15em] text-muted sm:text-sm">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
