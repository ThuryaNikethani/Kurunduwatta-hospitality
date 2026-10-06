import type { Metadata } from "next";
import { site } from "@/lib/site";
import { getDestinations, getTravelTimes } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import LocationMap from "@/components/sections/LocationMap";

export const metadata: Metadata = {
  title: "Location",
  description: `How to reach ${site.name} in ${site.location}.`,
};

export default async function LocationPage() {
  const [travelTimes, destinations] = await Promise.all([getTravelTimes(), getDestinations()]);

  return (
    <>
      <PageHero
        eyebrow="Location"
        title="Getting here"
        intro="Kurunduwatta Villa lies in the hills of Pitigala, in the green interior of Galle District on Sri Lanka's south-west. We are happy to arrange a private transfer from the airport or anywhere on the island."
      />
      <Container className="py-24">
        <LocationMap />
        <div className="mt-16 grid gap-16 md:grid-cols-2">
          <div>
            <h2 className="font-display text-4xl">Travel times</h2>
            <ul className="mt-6 divide-y divide-forest/10 border-y border-forest/10">
              {travelTimes.map((t) => (
                <li key={t.from} className="flex justify-between gap-4 py-4">
                  <span>{t.from}</span>
                  <span className="text-muted">{t.time}</span>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-muted">Times are approximate by car and depend on traffic.</p>
          </div>
          <div>
            <h2 className="font-display text-4xl">Nearby destinations</h2>
            <ul className="mt-6 space-y-6">
              {destinations.map((d) => (
                <li key={d.name} className="border-l-2 border-leaf pl-5">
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
