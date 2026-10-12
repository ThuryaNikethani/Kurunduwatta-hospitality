import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import PlannedSections from "@/components/ui/PlannedSections";
import BookingCTA from "@/components/sections/BookingCTA";

export const metadata: Metadata = {
  title: "Our Story",
  description: "Kurunduwatta Villa & Cottages — a unique Tea Garden Hotel in Pitigala, operated by Athukorala Group (Pvt) Ltd.",
};

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="Our Story"
        title="A unique Tea Garden Hotel"
        intro="Kurunduwatta Villa & Cottages is operated by Athukorala Group (Pvt) Ltd, offering a relaxing stay within a working tea estate and its surrounding natural beauty."
      />
      <PlannedSections
        sections={[
          {
            title: "A Tea Garden Hotel",
            note: "Enjoy comfortable, relaxing accommodation while surrounded by a living tea estate and the natural beauty of the tea-growing environment.",
          },
          {
            title: "Athukorala Tea Factory",
            note: "Guests can visit the Athukorala Tea Factory free of charge and experience the complete tea production process — from the tea-growing environment to the manufacturing of Ceylon Tea — with tea tasting and tea products to purchase.",
          },
          {
            title: "The name Kurunduwatta",
            note: "The name reflects our connection with the land, nature and the rich heritage of Ceylon Tea — where nature, tradition and warm Sri Lankan hospitality come together.",
          },
          {
            title: "Our specialty",
            note: "Kurunduwatta Villa is not simply a place to stay — it is a place to experience the journey of Ceylon Tea, bringing accommodation and authentic tea tourism together in one destination.",
          },
        ]}
      />
      <BookingCTA />
    </>
  );
}
