import type { Metadata } from "next";
import { getSiteT } from "@/lib/i18n/site-server";
import Image from "next/image";
import { getMenu } from "@/lib/site-content";
import { getMenu as getEnglishMenu } from "@/lib/cms";
import type { T } from "@/lib/i18n/translate";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import PlannedSections from "@/components/ui/PlannedSections";
import BookingCTA from "@/components/sections/BookingCTA";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteT();
  return {
    title: t("Dining"),
    description: t("Sri Lankan and international cuisine at Kurunduwatta Villa & Cottages: daily breakfast, lunch and dinner menus, buffets, BBQ, High Tea and à la carte."),
  };
}

// The BBQ Night price and service charge, read from the menu's BBQ line (as staff typed it in
// /admin/menu, e.g. "USD 40.00 per person + 10% service charge"), so the banner follows the menu.
async function bbqNote(t: T) {
  const lines = (await getEnglishMenu()).flatMap((c) => c.items.map((i) => ({ ...i, category: c.category })));
  // The "BBQ Night Menu" line, or else a per-person price in the BBQ section (not a dish such as
  // "Pork Chops with BBQ Glaze" elsewhere on the menu)
  const priced = lines.filter((i) => /USD\s*[\d.]+/i.test(i.description));
  const line = priced.find((i) => /bbq night/i.test(i.name)) ?? priced.find((i) => /bbq/i.test(i.category) && /per person/i.test(i.description));
  const amount = Number(line?.description.match(/USD\s*([\d.]+)/i)?.[1]);
  if (!line || !Number.isFinite(amount)) return t("Grilled meats, seafood and a live station with the chef. A minimum number of guests applies.");
  const price = `USD ${amount % 1 ? amount.toFixed(2) : amount}`;
  const rate = line.description.match(/([\d.]+)\s*%\s*service charge/i)?.[1];
  return rate
    ? t("Grilled meats, seafood and a live station with the chef: {price} per person plus {rate} service charge. A minimum number of guests applies.", { price, rate: `${rate}%` })
    : t("Grilled meats, seafood and a live station with the chef: {price} per person. A minimum number of guests applies.", { price });
}

export default async function DiningPage() {
  const [menu, t] = await Promise.all([getMenu(), getSiteT()]);
  const bbq = await bbqNote(t);

  return (
    <>
      <PageHero
        eyebrow={t("Dining")}
        title={t("Sri Lankan & international cuisine")}
        image="/images/gallery/dining-highlight.jpg"
        intro={t("Sri Lankan and Western breakfast, lunch and dinner, buffets, live BBQ nights, High Tea and an à la carte menu, served at Kurunduwatta Villa.")}
      />
      <PlannedSections
        sections={[
          { title: t("Buffets"), note: t("For groups under 10: three breakfast buffets (USD 12 to 15), three lunch buffets (USD 10 to 18) and three dinner buffets (USD 18 to 22) per person."), src: "/images/gallery/buffet.jpg" },
          { title: t("Live BBQ Nights"), note: bbq, src: "/images/gallery/bbq-grill-night.jpg" },
          { title: t("High Tea"), note: t("Ceylon Tea and tea-time treats in the tea garden. USD 10 per person."), src: "/images/gallery/high-tea.jpg" },
        ]}
      />

      <section className="bg-mist py-24">
        <Container>
          <p className="eyebrow mb-4">{t("Menu")}</p>
          <h2 className="mb-16 font-display text-5xl">{t("Our menu")}</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {menu.map((section, s) => (
              <Reveal key={s} className="rounded-2xl bg-cream p-6">
                <h3 className="border-b border-forest/15 pb-4 font-display text-3xl text-leaf-deep">{section.category}</h3>
                <ul className="mt-6 space-y-6">
                  {section.items.map((item, i) => (
                    <li key={i} className="flex items-start gap-4">
                      {item.image && (
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-cream">
                          <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium">{item.name}</p>
                        {item.description && <p className="mt-1 text-sm text-muted">{item.description}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>
      <BookingCTA />
    </>
  );
}
