import type { Metadata } from "next";
import { getSiteT } from "@/lib/i18n/site-server";
import { getGallery } from "@/lib/site-content";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import GalleryGrid from "@/components/gallery/GalleryGrid";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteT();
  return {
    title: t("Gallery"),
    description: t("Photos of Kurunduwatta Villa & Cottages, Pitigala."),
  };
}

export default async function GalleryPage() {
  const [photos, t] = await Promise.all([getGallery(), getSiteT()]);

  return (
    <>
      <PageHero
        eyebrow={t("Gallery")}
        title={t("Moments at Kurunduwatta")}
        intro={t("A glimpse of life on the estate. Tap any photo to view it full screen.")}
        image="/images/gallery/tea-pluckers.jpg"
      />
      <Container className="py-20">
        <GalleryGrid photos={photos} />
      </Container>
    </>
  );
}
