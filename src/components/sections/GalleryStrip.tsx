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

// GSAP pinned horizontal-scroll gallery on tablets and larger; a swipeable row on phones.
export default function GalleryStrip() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = track.current!;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px)", () => {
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
      });
      return () => mm.revert();
    },
    { scope: section },
  );

  return (
    <section ref={section} className="theme-dark overflow-hidden bg-forest text-cream">
      <div className="py-20 md:flex md:h-svh md:items-center md:py-0">
        <div className="mb-8 px-4 md:hidden">
          <p className="eyebrow mb-4">Gallery</p>
          <h2 className="font-display text-4xl">Moments at Kurunduwatta</h2>
          <p className="mt-3 text-cream/60">Swipe to wander through the estate.</p>
        </div>
        <div
          ref={track}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] md:snap-none md:gap-6 md:overflow-visible md:px-8 md:pb-0"
        >
          <div className="hidden w-[40vw] shrink-0 flex-col justify-center md:flex lg:w-[30vw]">
            <p className="eyebrow mb-4">Gallery</p>
            <h2 className="font-display text-5xl xl:text-6xl">Moments at Kurunduwatta</h2>
            <p className="mt-4 text-cream/60">Scroll to wander through the estate.</p>
          </div>
          {photos.map((label) => (
            <MediaPlaceholder
              key={label}
              label={label}
              src={gallery.find((photo) => photo.label === label)?.src} // same photo as on the Gallery page
              className="aspect-[3/4] w-[75vw] shrink-0 snap-start md:h-[60svh] md:w-auto"
              sizes="(min-width: 768px) 45svh, 75vw"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
