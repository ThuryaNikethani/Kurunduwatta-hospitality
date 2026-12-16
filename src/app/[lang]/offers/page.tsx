import type { Metadata } from "next";
import { getSiteT } from "@/lib/i18n/site-server";
import { getOffers } from "@/lib/site-content";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import Reveal from "@/components/motion/Reveal";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteT();
  return {
    title: t("Offers"),
    description: t("Packages and offers at Kurunduwatta Villa & Cottages."),
  };
}

export default async function OffersPage() {
  const [offers, t] = await Promise.all([getOffers(), getSiteT()]);

  return (
    <>
      <PageHero
        eyebrow={t("Offers")}
        title={t("Special offers")}
        image="/images/stays/garden-waterfall.jpg"
        intro={t("Packages for long stays, honeymoons and tea lovers. Final prices depend on room category, meal plan and package inclusions.")}
      />
      <Container className="grid gap-6 py-20 md:grid-cols-2 lg:grid-cols-3">
        {offers.map((offer) => (
          <Reveal key={offer.slug} className="flex h-full flex-col rounded-2xl border border-forest/10 bg-mist/40 p-8">
            <span className="w-fit rounded-full bg-leaf px-3 py-1 text-xs font-medium uppercase tracking-[0.12em] text-forest">{offer.saving}</span>
            <h2 className="mt-6 font-display text-4xl">{offer.title}</h2>
            <p className="mt-4 text-muted">{offer.summary}</p>
            <ul className="mt-6 flex-1 space-y-2 text-sm">
              {offer.includes.map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <span className="h-2 w-2 shrink-0 bg-amber" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs uppercase tracking-[0.2em] text-muted">{offer.validUntil}</p>
            <div className="mt-6">
              <Button href={`/booking?offer=${offer.slug}`} variant="dark">{t("Book this offer")}</Button>
            </div>
          </Reveal>
        ))}
      </Container>
    </>
  );
}
