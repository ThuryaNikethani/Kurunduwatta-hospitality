"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { galleryCategories, type GalleryPhoto } from "@/lib/types";
import GalleryPhotoMedia from "./GalleryPhotoMedia";
import Lightbox from "./Lightbox";
import { useSiteT } from "@/components/i18n/SiteLanguage";

// Filterable photo grid; clicking a photo opens it in the lightbox.
export default function GalleryGrid({ photos }: { photos: GalleryPhoto[] }) {
  const { t } = useSiteT();
  const [category, setCategory] = useState<string>("All");
  const [open, setOpen] = useState<number | null>(null);

  const shown = category === "All" ? photos : photos.filter((p) => p.category === category);
  const counts = Object.fromEntries(galleryCategories.map((c) => [c, photos.filter((p) => p.category === c).length]));

  return (
    <>
      <div className="mb-12 flex flex-wrap gap-2 text-sm" role="group" aria-label={t("Filter photos")}>
        {["All", ...galleryCategories].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            aria-pressed={category === c}
            className={`rounded-full border px-4 py-2 transition-colors ${
              category === c ? "border-forest bg-forest text-cream" : "border-forest/20 text-muted hover:border-forest/50"
            }`}
          >
            {t(c)} <span className="opacity-60">{c === "All" ? photos.length : counts[c]}</span>
          </button>
        ))}
      </div>

      <motion.div layout className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {shown.map((photo, i) => (
            <motion.button
              layout
              key={photo.label}
              type="button"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.3 }}
              onClick={() => setOpen(i)}
              className={`group relative block overflow-hidden rounded-2xl text-start ${photo.tall ? "sm:row-span-2" : ""}`}
              aria-label={t("Open photo: {photo}", { photo: photo.label })}
            >
              <div className="h-full transition-transform duration-700 group-hover:scale-105">
                <GalleryPhotoMedia
                  photo={photo}
                  className={photo.tall ? "aspect-[4/3] h-full sm:aspect-auto" : "aspect-[4/3]"}
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                />
              </div>
              <span className="pointer-events-none absolute end-4 top-4 rounded-full bg-forest/70 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-cream opacity-0 transition-opacity group-hover:opacity-100">
                {t("View")}
              </span>
            </motion.button>
          ))}
        </AnimatePresence>
      </motion.div>

      <Lightbox photos={shown} index={open} onChange={setOpen} onClose={() => setOpen(null)} />
    </>
  );
}
