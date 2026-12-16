import type { Metadata } from "next";
import { site } from "@/lib/site";
import { getDestinations, getTravelTimes } from "@/lib/site-content";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import LocationMap from "@/components/sections/LocationMap";
import { getSiteT } from "@/lib/i18n/site-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteT();
  return { title: t("Location"), description: t("How to reach {name} in {place}.", { name: site.name, place: t(site.location) }) };
}

export default async function LocationPage() {
  const [travelTimes, destinations, tr] = await Promise.all([getTravelTimes(), getDestinations(), getSiteT()]);

  return (
    <>
      <PageHero
        eyebrow={tr("Location")}
        title={tr("Getting here")}
        image="/images/stays/cottage-04-tea-garden.jpg"
        intro={tr("Kurunduwatta Villa & Cottages, Kurunduwatta No. 01, Pitigala, Sri Lanka. Call or WhatsApp us on +94 77 230 4946 for directions.")}
      />
      <Container className="py-20">
        <LocationMap />
        <div className="mt-16 grid gap-16 md:grid-cols-2">
          <div>
            <h2 className="font-display text-4xl">{tr("Travel times")}</h2>
            <ul className="mt-6 divide-y divide-forest/10 border-y border-forest/10">
              {travelTimes.map((t) => (
                <li key={t.from} className="flex justify-between gap-4 py-4">
                  <span>{t.from}</span>
                  <span className="text-muted">{t.time}</span>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-muted">{tr("Times are approximate by car and depend on traffic.")}</p>
          </div>
          <div>
            <h2 className="font-display text-4xl">{tr("Nearby destinations")}</h2>
            <ul className="mt-6 space-y-6">
              {destinations.map((d) => (
                <li key={d.name} className="rounded-xl bg-mist p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-display text-2xl">{d.name}</p>
                    <p className="text-sm text-amber-deep">{d.distance}</p>
                  </div>
                  <p className="mt-1 text-sm text-muted">{d.description}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </>
  );
}
