"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";
import { gallery } from "@/data/placeholder";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const photos = [
  "The tea garden",
  "Kurunduwatta Villa",
  "Athukorala Tea Factory",
  "Swimming pool",
  "Garden cottages",
  "Live BBQ night",
];

// GSAP pinned horizontal-scroll gallery.
export default function GalleryStrip() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = track.current!;
      gsap.to(el, {
        x: () => -(el.scrollWidth - window.innerWidth),
        ease: "none",
        scrollTrigger: {
          trigger: section.current,
          start: "top top",
          end: () => `+=${el.scrollWidth}`,
          scrub: 1,
          pin: true,
          invalidateOnRefresh: true,
        },
      });
    },
    { scope: section },
  );

  return (
    <section ref={section} className="theme-dark overflow-hidden bg-forest text-cream">
      <div className="flex h-svh items-center">
        <div ref={track} className="flex gap-6 px-4 md:px-8">
          <div className="flex w-[80vw] shrink-0 flex-col justify-center md:w-[30vw]">
            <p className="eyebrow mb-4">Gallery</p>
            <h2 className="font-display text-5xl md:text-6xl">Moments at Kurunduwatta</h2>
            <p className="mt-4 text-cream/60">Scroll to wander through the estate.</p>
          </div>
          {photos.map((label) => (
            <MediaPlaceholder
              key={label}
              label={label}
              src={gallery.find((photo) => photo.label === label)?.src} // same photo as on the Gallery page
              className="aspect-[3/4] h-[60svh] shrink-0"
              sizes="45svh"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
