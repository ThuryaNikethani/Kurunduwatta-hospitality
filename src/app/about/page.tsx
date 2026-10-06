import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import PlannedSections from "@/components/ui/PlannedSections";
import BookingCTA from "@/components/sections/BookingCTA";

export const metadata: Metadata = {
  title: "Our Story",
  description: "The story behind Kurunduwatta Villa, a tea garden hotel in Pitigala.",
};

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="Our Story"
        title="A tea garden, a family home"
        intro="Kurunduwatta has been in our family for generations. This is how a working tea garden became a place to stay."
      />
      <PlannedSections
        sections={[
          {
            title: "Heritage",
            note: "For generations, tea has been grown on these slopes and plucked by hand, two leaves and a bud at a time. The original estate bungalow still stands at the heart of the property, restored with care.",
          },
          {
            title: "A home for guests",
            note: "Friends began asking to stay, then friends of friends. We opened our first rooms to share the peace of the estate, and added villas built in harmony with the land.",
          },
          {
            title: "Rooted in the community",
            note: "Most of our team comes from Pitigala and the surrounding villages. We buy produce from local farmers, support the village school and practise sustainable estate farming.",
          },
          {
            title: "Our team",
            note: "From our tea maker to our cooks and therapists, our people are the heart of Kurunduwatta. Team profiles to be added.",
          },
        ]}
      />
      <BookingCTA />
    </>
  );
}
