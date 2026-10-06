"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";

gsap.registerPlugin(ScrollTrigger, useGSAP);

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
    <section ref={section} className="overflow-hidden bg-ink text-sand">
      <div className="flex h-svh items-center">
        <div ref={track} className="flex gap-6 px-4 md:px-8">
          <div className="flex w-[80vw] shrink-0 flex-col justify-center md:w-[30vw]">
            <p className="eyebrow mb-4">Gallery</p>
            <h2 className="font-display text-5xl">Moments at Kurunduwatte</h2>
          </div>
          {Array.from({ length: 6 }).map((_, i) => (
            <MediaPlaceholder key={i} label={`Photo ${i + 1}`} className="aspect-[3/4] h-[60svh] shrink-0" />
          ))}
        </div>
      </div>
    </section>
  );
}
