"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { sriLankaToday } from "@/lib/booking";
import type { Offer } from "@/lib/types";
import { useSiteT } from "@/components/i18n/SiteLanguage";

// Homepage popup for the featured offer (set in /admin/prices). Each visitor sees it once
// per offer: closing it, or following its links, means it won't show again.
export default function OfferPopup({ offer }: { offer: Offer }) {
  const { t } = useSiteT();
  const [open, setOpen] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const seenKey = `kv-offer-seen-${offer.slug}`;

  useEffect(() => {
    if (offer.featuredUntil && offer.featuredUntil < sriLankaToday()) return;
    let seen = false;
    try {
      seen = localStorage.getItem(seenKey) === "1";
    } catch {}
    if (seen) return;
    const timer = setTimeout(() => setOpen(true), 1500);
    return () => clearTimeout(timer);
  }, [offer.featuredUntil, seenKey]);

  function close() {
    setOpen(false);
    try {
      localStorage.setItem(seenKey, "1");
    } catch {}
  }

  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-forest/60 p-4 backdrop-blur-sm"
          onClick={close}
          data-lenis-prevent
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.3 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="offer-popup-title"
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90svh] w-full max-w-lg flex-col overflow-y-auto rounded-2xl bg-cream text-forest shadow-2xl"
          >
            <button
              ref={closeButton}
              type="button"
              onClick={close}
              aria-label={t("Close")}
              className="absolute end-3 top-3 z-10 rounded-full bg-cream/90 p-2 text-forest hover:bg-cream"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            </button>
            {offer.image && (
              <div className="relative aspect-[16/9] w-full shrink-0">
                <Image src={offer.image} alt="" fill sizes="(min-width: 640px) 512px, 100vw" className="object-cover" />
              </div>
            )}
            <div className="p-6 sm:p-8">
              <span className="w-fit rounded-full bg-amber px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.15em]">{t("New offer")}</span>
              <h2 id="offer-popup-title" className="mt-4 font-display text-4xl leading-tight">{offer.title}</h2>
              <p className="mt-2 text-lg font-medium text-leaf-deep">{offer.saving}</p>
              <p className="mt-3 text-muted">{offer.summary}</p>
              {offer.includes.length > 0 && (
                <ul className="mt-4 space-y-1.5 text-sm">
                  {offer.includes.slice(0, 4).map((item) => (
                    <li key={item} className="flex items-center gap-3">
                      <span className="h-2 w-2 shrink-0 bg-amber" />
                      {item}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={`/booking?offer=${offer.slug}`}
                  onClick={close}
                  className="rounded-full bg-forest px-6 py-3 text-sm font-medium text-cream transition-colors hover:bg-moss"
                >
                  {t("Book this offer")}
                </Link>
                <Link href="/offers" onClick={close} className="rounded-full border border-forest/25 px-6 py-3 text-sm font-medium hover:border-forest">
                  {t("See all offers")}
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
