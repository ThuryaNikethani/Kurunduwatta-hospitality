import { getFacilities, getHomepage } from "@/lib/site-content";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";

// Compact strip of what the villa offers.
export default async function Facilities() {
  const [facilities, { facilitiesTitle }] = await Promise.all([getFacilities(), getHomepage()]);

  return (
    <section className="theme-dark bg-forest py-16 text-cream">
      <Container>
        {facilitiesTitle && <p className="eyebrow mb-8">{facilitiesTitle}</p>}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {facilities.map((f, i) => (
            <Reveal key={f.title} className="rounded-xl border border-cream/10 p-5">
              <span className={`mb-4 block h-2.5 w-2.5 ${i % 2 ? "bg-amber" : "bg-leaf"}`} />
              <h3 className="font-display text-xl leading-tight">{f.title}</h3>
              <p className="mt-1 text-xs text-cream/60">{f.text}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
