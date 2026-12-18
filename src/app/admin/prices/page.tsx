import type { Metadata } from "next";
import { getAdminT } from "@/lib/i18n/admin-server";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { getExperiences, getExtras, getOffers, getStays } from "@/lib/cms";
import { experiences as ownExperiences, extras as ownExtras } from "@/data/placeholder";
import { capacityOf, hoursFor } from "@/lib/activity-hours";
import { photoChoices, siteContentChanges } from "@/lib/content-store";
import Container from "@/components/ui/Container";
import PricesEditor from "@/components/admin/PricesEditor";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Prices & offers"), robots: { index: false } };
}

// Room rates, offers & packages, extras and experience prices. Changes show on the website straight away.
export default async function AdminPricesPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");

  const t = await getAdminT();
  const [stays, offers, extras, experiences, changes, images] = await Promise.all([
    getStays(),
    getOffers(),
    getExtras(),
    getExperiences(),
    siteContentChanges(),
    photoChoices(),
  ]);

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Prices & offers")}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          {t("Prices are in USD. Saved changes show on the website and in new bookings straight away. Bookings already made keep their price.")}
        </p>
        <PricesEditor
          stays={stays.map((s) => ({ slug: s.slug, name: s.name, rates: s.rates, tiers: s.occupancyRates?.map((tier) => ({ label: `${tier.label} (${t("{count} guests", { count: tier.guests })})`, rates: tier.rates })) }))}
          offers={offers}
          extras={extras.map((e) => ({
            id: e.id,
            name: e.name,
            unit: e.unit,
            price: e.price,
            description: e.description,
            freeOnFullBoard: Boolean(e.freeOnFullBoard),
            added: !ownExtras.some((x) => x.id === e.id),
          }))}
          experiences={experiences.map((e) => ({
            slug: e.slug,
            title: e.title,
            perUnit: e.perUnit,
            price: e.price,
            priceFrom: e.priceFrom,
            description: e.description,
            includes: e.includes,
            summary: e.summary,
            duration: e.duration,
            image: e.image.src,
            added: !ownExperiences.some((x) => x.slug === e.slug),
            options: e.options ?? [],
            slotMinutes: e.slotMinutes ?? 0,
            capacity: capacityOf(e),
            opens: hoursFor(e).open,
            closes: hoursFor(e).close,
          }))}
          changes={changes}
          images={images}
        />
      </Container>
    </section>
  );
}
