import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import PlannedSections from "@/components/ui/PlannedSections";
import BookingCTA from "@/components/sections/BookingCTA";

export const metadata: Metadata = {
  title: "Dining",
  description: "Sri Lankan and international cuisine at Kurunduwatte Villa.",
};

export default function DiningPage() {
  return (
    <>
      <PageHero eyebrow="Dining" title="Dining headline" intro="Intro to the dining philosophy." />
      <PlannedSections
        sections={[
          { title: "The Restaurant", note: "Restaurant, opening hours and atmosphere." },
          { title: "Sri Lankan Flavours", note: "Signature dishes, rice & curry, local produce." },
          { title: "Private Dining", note: "Garden dinners, celebrations and in-villa dining." },
          { title: "Menus", note: "Downloadable menus — managed through the CMS." },
        ]}
      />
      <BookingCTA />
    </>
  );
}
