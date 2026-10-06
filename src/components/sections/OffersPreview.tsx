import Link from "next/link";
import { getOffers } from "@/lib/cms";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";

export default async function OffersPreview() {
  const offers = await getOffers();

  return (
    <section className="py-32">
      <Container>
        <SectionHeading eyebrow="Offers" title="Special offers" />
        <div className="divide-y divide-ink/10 border-y border-ink/10">
          {offers.map((offer) => (
            <Link key={offer.slug} href="/offers" className="flex flex-col justify-between gap-2 py-8 hover:text-gold md:flex-row md:items-center">
              <h3 className="font-display text-3xl">{offer.title}</h3>
              <p className="text-muted">{offer.summary}</p>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
