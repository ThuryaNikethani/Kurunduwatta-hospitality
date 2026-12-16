import MediaPlaceholder from "@/components/ui/MediaPlaceholder";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Carousel from "@/components/ui/Carousel";
import MoreLink from "@/components/ui/MoreLink";
import { getHomepage } from "@/lib/site-content";
import { getSiteT } from "@/lib/i18n/site-server";

// A row of photos from the estate with arrows; the full gallery is on /gallery.
export default async function GalleryStrip() {
  const [{ galleryPhotos, headings }, t] = await Promise.all([getHomepage(), getSiteT()]);

  return (
    <section className="theme-dark bg-forest py-20 text-cream md:py-24">
      <Container>
        <SectionHeading {...headings.gallery} />
        <Carousel
          label={t("Photos")}
          dark
          itemClassName="w-[75%] sm:w-[45%] lg:w-[calc((100%-2.5rem)/3)]"
          footer={<MoreLink href="/gallery">{t("View the gallery")}</MoreLink>}
        >
          {galleryPhotos.map((photo) => (
            <MediaPlaceholder
              key={photo.src + photo.label}
              label={photo.label}
              src={photo.src}
              className="aspect-[4/5] rounded-2xl"
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 45vw, 75vw"
            />
          ))}
        </Carousel>
      </Container>
    </section>
  );
}
