import type { Metadata } from "next";
import { getStays } from "@/lib/site-content";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import StayList from "@/components/sections/StayList";
import BookingCTA from "@/components/sections/BookingCTA";
import { getSiteT } from "@/lib/i18n/site-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteT();
  return {
    title: t("Villas & Rooms"),
    description: t("Villa rooms, suites, the full villa and garden cottages at Kurunduwatta Villa & Cottages, Pitigala."),
  };
}

export default async function StayPage() {
  const [stays, t] = await Promise.all([getStays(), getSiteT()]);

  return (
    <>
      <PageHero
        eyebrow={t("Stay")}
        title={t("Villa rooms & cottages")}
        image="/images/stays/suite-pool-view.jpg"
        intro={t("Prices shown are Bed & Breakfast rates per night. Room Only, Half Board and Full Board are also available. Every guest enjoys a free visit to the Athukorala Tea Factory.")}
      />
      <Container className="py-20">
        <StayList stays={stays} />
      </Container>
      <BookingCTA />
    </>
  );
}
