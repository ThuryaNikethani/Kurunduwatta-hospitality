import { getTestimonials } from "@/lib/cms";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/motion/Reveal";

export default async function Testimonials() {
  const testimonials = await getTestimonials();

  return (
    <section className="bg-mist py-32">
      <Container>
        <SectionHeading eyebrow="Guest stories" title="Kind words from our guests" />
        <div className="grid gap-8 md:grid-cols-3">
          {testimonials.map((t) => (
            <Reveal key={t.author} className="flex h-full flex-col bg-cream p-10">
              <p className="text-amber" aria-label={`${t.rating} out of 5 stars`}>
                {"★".repeat(t.rating)}
              </p>
              <blockquote className="mt-6 flex-1 font-display text-2xl leading-snug">
                &ldquo;{t.quote}&rdquo;
              </blockquote>
              <p className="mt-8 text-sm uppercase tracking-[0.2em] text-muted">
                {t.author} · {t.origin}
              </p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
