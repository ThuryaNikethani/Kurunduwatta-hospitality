import Link from "next/link";
import { getOffers } from "@/lib/cms";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";

export default async function OffersPreview() {
  const offers = await getOffers();

  return (
    <section className="py-32">
      <Container>
        <SectionHeading eyebrow="Offers" title="Special offers" intro="Book direct for our best rates and exclusive packages." />
        <div className="divide-y divide-forest/10 border-y border-forest/10">
          {offers.map((offer) => (
            <Link
              key={offer.slug}
              href="/offers"
              className="group grid gap-2 py-8 md:grid-cols-[1fr_1.4fr_auto] md:items-center md:gap-8"
            >
              <h3 className="font-display text-3xl transition-colors group-hover:text-leaf-deep">{offer.title}</h3>
              <p className="text-muted">{offer.summary}</p>
              <span className="text-sm uppercase tracking-[0.2em] text-amber-deep">{offer.saving} →</span>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
