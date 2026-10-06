import type { Metadata } from "next";
import { getStays } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import StayCard from "@/components/sections/StayCard";
import BookingCTA from "@/components/sections/BookingCTA";

export const metadata: Metadata = {
  title: "Villas & Rooms",
  description: "Private villas, suites and rooms at Kurunduwatta Villa, a tea garden hotel in Pitigala.",
};

export default async function StayPage() {
  const stays = await getStays();

  return (
    <>
      <PageHero
        eyebrow="Stay"
        title="Villas, suites & rooms"
        intro="Every room looks out over the tea garden or the hills. All stays include daily breakfast, Wi-Fi and an afternoon tea tasting."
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
