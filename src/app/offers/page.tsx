import type { Metadata } from "next";
import { getOffers } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import Reveal from "@/components/motion/Reveal";

export const metadata: Metadata = {
  title: "Offers",
  description: "Special offers and packages at Kurunduwatte Villa.",
};

export default async function OffersPage() {
  const offers = await getOffers();

  return (
    <>
      <PageHero eyebrow="Offers" title="Special offers" intro="Packages and seasonal rates." />
      <Container className="grid gap-8 py-24 md:grid-cols-2">
        {offers.map((offer) => (
          <Reveal key={offer.slug} className="border border-ink/10 p-10">
            <p className="eyebrow">Valid until {offer.validUntil}</p>
            <h2 className="mt-4 font-display text-4xl">{offer.title}</h2>
            <p className="mt-4 text-muted">{offer.summary}</p>
            <div className="mt-8">
              <Button href={`/booking?offer=${offer.slug}`}>Book this offer</Button>
            </div>
          </Reveal>
        ))}
      </Container>
    </>
  );
}
