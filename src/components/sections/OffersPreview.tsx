import Link from "next/link";
import { getHomepage, getOffers } from "@/lib/site-content";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Carousel from "@/components/ui/Carousel";
import MoreLink from "@/components/ui/MoreLink";
import { getSiteT } from "@/lib/i18n/site-server";

// Offer cards: name, price and a button; what's included is on /offers.
export default async function OffersPreview() {
  const [offers, { headings }, t] = await Promise.all([getOffers(), getHomepage(), getSiteT()]);

  return (
    <section className="py-20 md:py-24">
      <Container>
        <SectionHeading {...headings.offers} />
        <Carousel label={t("Special offers")} footer={<MoreLink href="/offers">{t("See all offers")}</MoreLink>}>
          {offers.map((offer) => (
            <Link
              key={offer.slug}
              href="/offers"
              className="group theme-dark leaf-pattern flex h-full min-h-64 flex-col rounded-2xl p-6 text-cream transition-shadow hover:shadow-xl"
            >
              <span className="w-fit rounded-full bg-cream/15 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em]">{t("Book direct")}</span>
              <h3 className="mt-5 font-display text-3xl leading-tight">{offer.title}</h3>
              <div className="mt-auto flex items-end justify-between gap-4 pt-8">
                <p className="text-lg font-medium text-amber">{offer.saving}</p>
                <span className="shrink-0 rounded-full bg-amber px-5 py-2 text-sm font-medium text-forest transition-colors group-hover:bg-amber-light">{t("View offer")}</span>
              </div>
            </Link>
          ))}
        </Carousel>
      </Container>
    </section>
  );
}
