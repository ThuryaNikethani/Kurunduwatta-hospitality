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
import OfferPopup from "@/components/sections/OfferPopup";
import { getFeaturedOffer, getHomepage } from "@/lib/site-content";

// Refresh every 5 minutes so newly approved reviews appear (approving also refreshes it straight away).
export const revalidate = 300;

export default async function HomePage() {
  const [{ hero }, featured] = await Promise.all([getHomepage(), getFeaturedOffer()]);

  return (
    <>
      <Hero {...hero} />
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
      {featured && <OfferPopup offer={featured} />}
    </>
  );
}
