import type { Metadata } from "next";
import { getStays } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import StayList from "@/components/sections/StayList";
import BookingCTA from "@/components/sections/BookingCTA";

export const metadata: Metadata = {
  title: "Villas & Rooms",
  description: "Villa rooms, suites, the full villa and garden cottages at Kurunduwatta Villa & Cottages, Pitigala.",
};

export default async function StayPage() {
  const stays = await getStays();

  return (
    <>
      <PageHero
        eyebrow="Stay"
        title="Villa rooms & cottages"
        image="/images/stays/suite-pool-view.jpg"
        intro="Prices shown are Bed & Breakfast rates per night. Room Only, Half Board and Full Board are also available. Every guest enjoys a free visit to the Athukorala Tea Factory."
      />
      <Container className="py-20">
        <StayList stays={stays} />
      </Container>
      <BookingCTA />
    </>
  );
}
