import { getStats } from "@/lib/cms";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import MoreLink from "@/components/ui/MoreLink";

// Welcome line with key facts; the full story is on /about.
export default async function Intro() {
  const stats = await getStats();

  return (
    <section className="py-20 md:py-24">
      <Container>
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-3xl">
            <p className="eyebrow mb-4">Welcome to Kurunduwatta</p>
            <h2 className="font-display text-4xl leading-tight md:text-5xl">
              Not simply a place to stay, but a place to experience the journey of <span className="italic text-leaf-deep">Ceylon Tea</span>.
            </h2>
          </div>
          <MoreLink href="/about">Our story</MoreLink>
        </Reveal>

        <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
          {stats.map((s) => (
            <Reveal key={s.label} className="rounded-xl bg-mist p-5 sm:p-6">
              <p className="font-display text-4xl text-leaf-deep">{s.value}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.15em] text-muted">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
