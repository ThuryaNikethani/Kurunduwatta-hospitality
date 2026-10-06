import Hero from "@/components/sections/Hero";
import Intro from "@/components/sections/Intro";
import StaysPreview from "@/components/sections/StaysPreview";
import Facilities from "@/components/sections/Facilities";
import ExperiencesPreview from "@/components/sections/ExperiencesPreview";
import Highlights from "@/components/sections/Highlights";
import GalleryStrip from "@/components/sections/GalleryStrip";
import OffersPreview from "@/components/sections/OffersPreview";
import Testimonials from "@/components/sections/Testimonials";
import LocationTeaser from "@/components/sections/LocationTeaser";
import BookingCTA from "@/components/sections/BookingCTA";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Intro />
      <StaysPreview />
      <Facilities />
      <ExperiencesPreview />
      <Highlights />
      <GalleryStrip />
      <OffersPreview />
      <Testimonials />
      <LocationTeaser />
      <BookingCTA />
    </>
  );
}
