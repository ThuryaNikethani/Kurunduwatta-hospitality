import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import PlannedSections from "@/components/ui/PlannedSections";
import BookingCTA from "@/components/sections/BookingCTA";

export const metadata: Metadata = {
  title: "Wellness",
  description: "Spa, Ayurveda and yoga at Kurunduwatte Villa.",
};

export default function WellnessPage() {
  return (
    <>
      <PageHero eyebrow="Wellness" title="Wellness headline" intro="Intro to wellbeing at the villa." />
      <PlannedSections
        sections={[
          { title: "Spa & Ayurveda", note: "Treatments, therapies and spa menu." },
          { title: "Yoga & Meditation", note: "Sessions, schedule and setting." },
          { title: "Pool & Gardens", note: "Pool, sun deck and garden spaces." },
        ]}
      />
      <BookingCTA />
    </>
  );
}
