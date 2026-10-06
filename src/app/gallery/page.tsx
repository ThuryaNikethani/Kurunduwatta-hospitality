import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photos and videos of Kurunduwatte Villa, Pitigala.",
};

const categories = ["All", "Villas", "Dining", "Wellness", "Surroundings"];

export default function GalleryPage() {
  return (
    <>
      <PageHero eyebrow="Gallery" title="Moments at Kurunduwatte" />
      <Container className="py-24">
        {/* Category filter + lightbox - to be wired to Cloudinary images */}
        <div className="mb-12 flex flex-wrap gap-6 text-xs uppercase tracking-[0.2em]">
          {categories.map((c) => (
            <span key={c} className="text-muted">{c}</span>
          ))}
        </div>
        <div className="columns-1 gap-6 space-y-6 md:columns-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <Reveal key={i}>
              <MediaPlaceholder label={`Photo ${i + 1}`} className={i % 3 === 0 ? "aspect-[3/4]" : "aspect-[4/3]"} />
            </Reveal>
          ))}
        </div>
      </Container>
    </>
  );
}
