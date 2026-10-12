import type { Metadata } from "next";
import { getStays } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import StayCard from "@/components/sections/StayCard";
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
        intro="Prices shown are Bed & Breakfast rates per night. Room Only, Half Board and Full Board are also available. Every guest enjoys a free visit to the Athukorala Tea Factory."
      />
      {/* Filters (villa / suite / room, guests) - to be added */}
      <Container className="grid gap-x-10 gap-y-16 py-24 md:grid-cols-2 lg:grid-cols-3">
        {stays.map((stay) => (
          <Reveal key={stay.slug}>
            <StayCard stay={stay} />
          </Reveal>
        ))}
      </Container>
      <BookingCTA />
    </>
  );
}
