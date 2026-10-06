import type { Metadata } from "next";
import { site } from "@/lib/site";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import LocationMap from "@/components/sections/LocationMap";

export const metadata: Metadata = {
  title: "Location",
  description: `How to reach ${site.name} in ${site.location}.`,
};

const travelTimes = [
  { from: "Bandaranaike International Airport", time: "TBC" },
  { from: "Colombo", time: "TBC" },
  { from: "Galle", time: "TBC" },
];

export default function LocationPage() {
  return (
    <>
      <PageHero eyebrow="Location" title="Getting here" intro={site.location} />
      <Container className="py-24">
        <LocationMap />
        <div className="mt-16 grid gap-12 md:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl">Travel times</h2>
            <ul className="mt-6 divide-y divide-ink/10">
              {travelTimes.map((t) => (
                <li key={t.from} className="flex justify-between py-4">
                  <span>{t.from}</span>
                  <span className="text-muted">{t.time}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-3xl">Nearby destinations</h2>
            <p className="mt-6 text-muted">
              Nearby attractions, distances and transfer options — to be added.
            </p>
          </div>
        </div>
      </Container>
    </>
  );
}
