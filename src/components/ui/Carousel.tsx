"use client";

import { Children, useCallback, useEffect, useRef, useState } from "react";
import { useSiteT } from "@/components/i18n/SiteLanguage";

// Side-scrolling row of cards with arrow buttons. Swipe on phones, arrows on any screen.
// `footer` (e.g. a "Discover all" link) sits on the left, the arrows on the right.
export default function Carousel({
  children,
  label,
  itemClassName = "w-[82%] sm:w-[46%] lg:w-[calc((100%-2.5rem)/3)]",
  footer,
  dark = false,
}: {
  children: React.ReactNode;
  label: string;
  itemClassName?: string;
  footer?: React.ReactNode;
  dark?: boolean;
}) {
  const { t, dir } = useSiteT();
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const scrolled = Math.abs(el.scrollLeft); // right-to-left pages count from 0 down
    setEdges({ start: scrolled < 8, end: scrolled + el.clientWidth > el.scrollWidth - 8 });
  }, []);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update]);

  const move = (direction: number) => track.current?.scrollBy({ left: (dir === "rtl" ? -direction : direction) * track.current.clientWidth * 0.85, behavior: "smooth" });

  const arrow = `flex h-11 w-11 items-center justify-center rounded-lg transition-colors disabled:opacity-30 ${
    dark ? "bg-cream text-forest hover:bg-leaf" : "bg-forest text-cream hover:bg-moss"
  }`;

  return (
    <div>
      <div
        ref={track}
        onScroll={update}
        role="region"
        aria-label={label}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {Children.map(children, (child) => (
          <div className={`shrink-0 snap-start ${itemClassName}`}>{child}</div>
        ))}
      </div>
      <div className="mt-8 flex items-center justify-between gap-4">
        <div>{footer}</div>
        {!(edges.start && edges.end) && (
          <div className="flex gap-2">
            <button type="button" onClick={() => move(-1)} disabled={edges.start} className={arrow} aria-label={t("Previous")}>
              <svg viewBox="0 0 16 16" className="h-4 w-4 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                <path d="M15 8H2m5 5L2 8l5-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button type="button" onClick={() => move(1)} disabled={edges.end} className={arrow} aria-label={t("Next")}>
              <svg viewBox="0 0 16 16" className="h-4 w-4 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                <path d="M1 8h13m-5-5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
