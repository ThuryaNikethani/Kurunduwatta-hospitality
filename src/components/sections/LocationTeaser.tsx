import { getTravelTimes } from "@/lib/cms";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";
import Reveal from "@/components/motion/Reveal";
import LocationMap from "./LocationMap";

export default async function LocationTeaser() {
  const travelTimes = await getTravelTimes();

  return (
    <section className="py-32">
      <Container className="grid gap-12 md:grid-cols-[1fr_1.6fr]">
        <div>
          <SectionHeading
            eyebrow="Location"
            title="Find us in Pitigala"
            intro="In the green interior of Galle District — close enough to the beaches, far enough for peace and quiet."
          />
          <ul className="divide-y divide-forest/10 border-y border-forest/10">
            {travelTimes.map((t) => (
              <li key={t.from} className="flex justify-between gap-4 py-3 text-sm">
                <span>{t.from}</span>
                <span className="text-muted">{t.time}</span>
              </li>
            ))}
          </ul>
          <div className="mt-10">
            <Button href="/location" variant="outline">Getting here</Button>
          </div>
        </div>
        <Reveal>
          <LocationMap />
        </Reveal>
      </Container>
    </section>
  );
}
