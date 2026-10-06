import type { Metadata } from "next";
import { getStays } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import StayCard from "@/components/sections/StayCard";

export const metadata: Metadata = {
  title: "Villas & Rooms",
  description: "Private villas, suites and rooms at Kurunduwatte Villa, Pitigala.",
};

export default async function StayPage() {
  const stays = await getStays();

  return (
    <>
      <PageHero eyebrow="Stay" title="Villas, suites & rooms" intro="Intro to the accommodation collection." />
      {/* Filters (villa / suite / room, guests) - to be added */}
      <Container className="grid gap-12 py-24 md:grid-cols-3">
        {stays.map((stay) => (
          <Reveal key={stay.slug}>
            <StayCard stay={stay} />
          </Reveal>
        ))}
      </Container>
    </>
  );
}
