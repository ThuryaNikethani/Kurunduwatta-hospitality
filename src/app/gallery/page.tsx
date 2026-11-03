import type { Metadata } from "next";
import { getGallery } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import GalleryGrid from "@/components/gallery/GalleryGrid";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photos of Kurunduwatta Villa & Cottages, Pitigala.",
};

export default async function GalleryPage() {
  const photos = await getGallery();

  return (
    <>
      <PageHero
        eyebrow="Gallery"
        title="Moments at Kurunduwatta"
        intro="A glimpse of life on the estate. Tap any photo to view it full screen."
        image="/images/gallery/tea-pluckers.jpg"
      />
      <Container className="py-20">
        <GalleryGrid photos={photos} />
      </Container>
    </>
  );
}
