import { getTestimonials } from "@/lib/cms";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";

export default async function Testimonials() {
  const testimonials = await getTestimonials();

  return (
    <section className="bg-stone/40 py-32">
      <Container className="text-center">
        <p className="eyebrow mb-8">Guest stories</p>
        {testimonials.map((t) => (
          <Reveal key={t.author}>
            <blockquote className="mx-auto max-w-3xl font-display text-3xl leading-snug md:text-4xl">
              &ldquo;{t.quote}&rdquo;
            </blockquote>
            <p className="mt-6 text-sm uppercase tracking-[0.2em] text-muted">
              {t.author} · {t.origin}
            </p>
          </Reveal>
        ))}
      </Container>
    </section>
  );
}
