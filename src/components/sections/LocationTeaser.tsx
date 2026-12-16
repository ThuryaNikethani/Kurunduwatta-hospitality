import { getHomepage, getTravelTimes } from "@/lib/site-content";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import MoreLink from "@/components/ui/MoreLink";
import Reveal from "@/components/motion/Reveal";
import LocationMap from "./LocationMap";
import { getSiteT } from "@/lib/i18n/site-server";

export default async function LocationTeaser() {
  const [travelTimes, { headings }, t] = await Promise.all([getTravelTimes(), getHomepage(), getSiteT()]);

  return (
    <section className="py-20 md:py-24">
      <Container className="grid items-center gap-12 md:grid-cols-[1fr_1.4fr]">
        <div>
          <SectionHeading {...headings.location} />
          <div className="grid grid-cols-2 gap-3">
            {travelTimes.map((t) => (
              <div key={t.from} className="rounded-xl bg-mist p-4">
                <p className="text-sm font-medium leading-tight">{t.from}</p>
                <p className="mt-1 text-xs text-muted">{t.time}</p>
              </div>
            ))}
          </div>
          <div className="mt-8">
            <MoreLink href="/location">{t("Getting here")}</MoreLink>
          </div>
        </div>
        <Reveal>
          <LocationMap />
        </Reveal>
      </Container>
    </section>
  );
}
