"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { GalleryPhoto } from "@/lib/types";
import GalleryPhotoMedia from "./GalleryPhotoMedia";
import { useSiteT } from "@/components/i18n/SiteLanguage";

// Full-screen photo viewer: arrows / Esc on keyboard, swipe on phones.
export default function Lightbox({
  photos,
  index,
  onChange,
  onClose,
}: {
  photos: GalleryPhoto[];
  index: number | null;
  onChange: (index: number) => void;
  onClose: () => void;
}) {
  const { t, dir } = useSiteT();
  const closeButton = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<number | null>(null);
  const open = index !== null;
  const count = photos.length;

  const prev = () => index !== null && onChange((index - 1 + count) % count);
  const next = () => index !== null && onChange((index + 1) % count);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      // right-to-left pages: the arrow pointing back is on the right
      if (e.key === "ArrowLeft") (dir === "rtl" ? next : prev)();
      if (e.key === "ArrowRight") (dir === "rtl" ? prev : next)();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index]);

  const photo = index !== null ? photos[index] : null;
  const arrow =
    "absolute top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-cream/10 text-2xl text-cream backdrop-blur transition-colors hover:bg-leaf hover:text-forest";

  return (
    <AnimatePresence>
      {photo && (
        <motion.div
          data-lenis-prevent
          role="dialog"
          aria-modal="true"
          aria-label={t("{photo}, photo {n} of {count}", { photo: photo.label, n: index! + 1, count })}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="theme-dark fixed inset-0 z-[70] flex flex-col bg-forest text-cream"
          onClick={onClose}
          onTouchStart={(e) => (touchStart.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchStart.current === null) return;
            const dx = e.changedTouches[0].clientX - touchStart.current;
            if (Math.abs(dx) > 50) ((dx > 0) !== (dir === "rtl") ? prev : next)();
            touchStart.current = null;
          }}
        >
          <div className="flex items-center justify-between px-4 py-4 md:px-8">
            <p className="text-sm text-cream/70">
              {index! + 1} / {count}
            </p>
            <button
              ref={closeButton}
              type="button"
              onClick={onClose}
              className="text-sm font-medium underline underline-offset-4 hover:text-leaf"
              aria-label={t("Close photo viewer")}
            >
              {t("Close")} ✕
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center px-4 pb-6 md:px-20" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={prev} className={`${arrow} start-2 md:start-6`} aria-label={t("Previous photo")}>
              <span className="rtl:rotate-180">‹</span>
            </button>
            <motion.figure
              key={index}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              className="w-full max-w-5xl"
            >
              <GalleryPhotoMedia photo={photo} className="aspect-[3/2] w-full" sizes="(min-width: 1024px) 64rem, 100vw" priority />
              <figcaption className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-display text-2xl md:text-3xl">{photo.label}</span>
                <span className="eyebrow">{t(photo.category)}</span>
              </figcaption>
            </motion.figure>
            <button type="button" onClick={next} className={`${arrow} end-2 md:end-6`} aria-label={t("Next photo")}>
              <span className="rtl:rotate-180">›</span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
