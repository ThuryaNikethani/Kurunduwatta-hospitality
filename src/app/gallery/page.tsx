import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photos of Kurunduwatta Villa & Cottages, Pitigala.",
};

const categories = ["All", "Villas", "Dining", "Wellness", "Surroundings"];

const photos = [
  { label: "The tea garden", tall: true },
  { label: "Kurunduwatta Villa" },
  { label: "Swimming pool" },
  { label: "Athukorala Tea Factory", tall: true },
  { label: "Garden cottages" },
  { label: "Ayurveda spa" },
  { label: "Sri Lankan rice & curry", tall: true },
  { label: "Kayaking & boat rides" },
  { label: "Live BBQ night" },
];

export default function GalleryPage() {
  return (
    <>
      <PageHero eyebrow="Gallery" title="Moments at Kurunduwatta" intro="A glimpse of life on the estate." />
      <Container className="py-24">
        {/* Category filter + lightbox - to be wired to Cloudinary images */}
        <div className="mb-12 flex flex-wrap gap-3 text-xs uppercase tracking-[0.2em]">
          {categories.map((c, i) => (
            <span key={c} className={`border px-4 py-2 ${i === 0 ? "border-forest bg-forest text-cream" : "border-forest/20 text-muted"}`}>
              {c}
            </span>
          ))}
        </div>
        <div className="columns-1 gap-6 space-y-6 sm:columns-2 lg:columns-3">
          {photos.map((photo) => (
            <Reveal key={photo.label} className="break-inside-avoid">
              <MediaPlaceholder label={photo.label} className={photo.tall ? "aspect-[3/4]" : "aspect-[4/3]"} />
            </Reveal>
          ))}
        </div>
      </Container>
    </>
  );
}
