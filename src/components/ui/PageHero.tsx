import Container from "./Container";

// Standard hero banner for inner pages.
export default function PageHero({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <section className="bg-ink pt-40 pb-24 text-sand">
      <Container>
        <p className="eyebrow mb-4">{eyebrow}</p>
        <h1 className="font-display text-5xl md:text-7xl">{title}</h1>
        {intro && <p className="mt-6 max-w-2xl text-lg text-sand/70">{intro}</p>}
      </Container>
    </section>
  );
}
