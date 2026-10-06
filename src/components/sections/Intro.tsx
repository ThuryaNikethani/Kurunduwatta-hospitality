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
            A family estate of tea and cinnamon, now open to <span className="italic text-leaf-deep">guests</span>.
          </h2>
        </Reveal>
        <Reveal className="self-end">
          <p className="text-lg text-muted">
            <em>Kurunduwatta</em> means &ldquo;cinnamon garden&rdquo; in Sinhala. For generations this
            land in Pitigala has grown cinnamon and tea. Today the old estate bungalow and its new
            villas welcome travellers looking for quiet, nature and genuine Sri Lankan warmth.
          </p>
          <div className="mt-8">
            <Button href="/about" variant="outline">Our story</Button>
          </div>
        </Reveal>
      </Container>

      <Container className="mt-24 grid grid-cols-2 gap-px bg-forest/10 md:grid-cols-4">
        {stats.map((s) => (
          <Reveal key={s.label} className="bg-cream p-8">
            <p className="font-display text-5xl text-leaf-deep">{s.value}</p>
            <p className="mt-2 text-sm uppercase tracking-[0.15em] text-muted">{s.label}</p>
          </Reveal>
        ))}
      </Container>
    </section>
  );
}
