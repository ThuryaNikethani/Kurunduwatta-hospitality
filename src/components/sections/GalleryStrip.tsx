import MediaPlaceholder from "@/components/ui/MediaPlaceholder";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Carousel from "@/components/ui/Carousel";
import MoreLink from "@/components/ui/MoreLink";
import { gallery } from "@/data/placeholder";

const photos = [
  "The tea garden",
  "Kurunduwatta Villa",
  "Athukorala Tea Factory",
  "Swimming pool",
  "Garden cottages",
  "Live BBQ night",
];

// A row of photos from the estate with arrows; the full gallery is on /gallery.
export default function GalleryStrip() {
  return (
    <section className="theme-dark bg-forest py-20 text-cream md:py-24">
      <Container>
        <SectionHeading eyebrow="Gallery" title="Moments at Kurunduwatta" />
        <Carousel
          label="Photos"
          dark
          itemClassName="w-[75%] sm:w-[45%] lg:w-[calc((100%-2.5rem)/3)]"
          footer={<MoreLink href="/gallery">View the gallery</MoreLink>}
        >
          {photos.map((label) => (
            <MediaPlaceholder
              key={label}
              label={label}
              src={gallery.find((photo) => photo.label === label)?.src} // same photo as on the Gallery page
              className="aspect-[4/5] rounded-2xl"
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 45vw, 75vw"
            />
          ))}
        </Carousel>
      </Container>
    </section>
  );
}
