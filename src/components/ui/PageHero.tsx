import Container from "./Container";
import LogoMark from "./LogoMark";

// Standard hero banner for inner pages.
export default function PageHero({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <section className="theme-dark leaf-pattern pt-44 pb-24 text-cream">
      <Container>
        <LogoMark className="mb-8 h-5" />
        <p className="eyebrow mb-4">{eyebrow}</p>
        <h1 className="font-display text-5xl md:text-7xl">{title}</h1>
        {intro && <p className="mt-6 max-w-2xl text-lg text-cream/75">{intro}</p>}
      </Container>
    </section>
  );
}
