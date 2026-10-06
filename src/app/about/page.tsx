import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import PlannedSections from "@/components/ui/PlannedSections";

export const metadata: Metadata = {
  title: "Our Story",
  description: "The story behind Kurunduwatte Villa in Pitigala.",
};

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="Our Story" title="Story headline" intro="Intro to the villa's heritage." />
      <PlannedSections
        sections={[
          { title: "Heritage", note: "History of the estate and the name Kurunduwatte." },
          { title: "Philosophy", note: "Hospitality values, sustainability and community." },
          { title: "Our Team", note: "The people who welcome our guests." },
        ]}
      />
    </>
  );
}
