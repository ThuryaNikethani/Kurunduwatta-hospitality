"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { navigation, site } from "@/lib/site";
import { sriLankaToday } from "@/lib/booking";
import type { Offer } from "@/lib/types";
import { LanguagePicker, useSiteT } from "@/components/i18n/SiteLanguage";

export type FeaturedOffer = Pick<Offer, "slug" | "title" | "saving" | "featuredUntil">;

// Menu button and logo on the left, quick links and Book Now on the right.
// On the homepage it sits see-through over the hero photo until the page is scrolled.
// A featured offer (set in /admin/prices) is announced in a strip above it while at the top of the page.
export default function Header({ featured }: { featured: FeaturedOffer | null }) {
  const pathname = usePathname();
  const { t } = useSiteT();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [stripClosed, setStripClosed] = useState(false);

  // Closed for the rest of this visit, or past its last day
  const stripKey = featured ? `kv-offer-strip-${featured.slug}` : "";
  useEffect(() => {
    if (!featured) return;
    let closed = false;
    try {
      closed = sessionStorage.getItem(stripKey) === "closed";
    } catch {}
    if (closed || (featured.featuredUntil && featured.featuredUntil < sriLankaToday())) setStripClosed(true);
  }, [featured, stripKey]);

  function closeStrip() {
    setStripClosed(true);
    try {
      sessionStorage.setItem(stripKey, "closed");
    } catch {}
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (pathname.startsWith("/admin")) return null; // the admin dashboard has its own sidebar menu

  const overHero = pathname === "/" && !scrolled;
  const showStrip = featured && !stripClosed && !scrolled && !pathname.startsWith("/admin");

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
          overHero ? "bg-gradient-to-b from-black/45 to-transparent text-cream" : "border-b border-forest/10 bg-cream/95 text-forest backdrop-blur-md"
        }`}
      >
        {featured && (
          <div
            className={`grid bg-amber text-forest transition-[grid-template-rows] duration-300 ${showStrip ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
            aria-hidden={!showStrip}
          >
            <div className="min-h-0 overflow-hidden">
              <div className="relative mx-auto flex max-w-7xl items-center justify-center gap-3 px-10 py-2 text-center text-xs md:text-sm">
                <span className="rounded-full bg-forest px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-amber">{t("New")}</span>
                <Link href="/offers" tabIndex={showStrip ? 0 : -1} className="line-clamp-2 font-medium hover:underline md:truncate">
                  {featured.title} · {featured.saving} <span aria-hidden className="inline-block rtl:rotate-180">→</span>
                </Link>
                <button
                  type="button"
                  onClick={closeStrip}
                  tabIndex={showStrip ? 0 : -1}
                  aria-label={t("Close offer announcement")}
                  className="absolute right-2 p-2 hover:opacity-70 md:right-6"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-8">
          <div className="flex items-center gap-3 md:gap-5">
            <button type="button" onClick={() => setOpen(true)} className="-ml-2 p-2" aria-label={t("Open menu")} aria-expanded={open}>
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="M3 6h18M3 12h18M3 18h18" strokeLinecap="round" />
              </svg>
            </button>
            <Link href="/">
              <Image
                src={overHero ? "/images/logo-light.png" : "/images/logo.png"}
                alt={site.name}
                width={160}
                height={84}
                priority
                className={`h-10 w-auto md:h-12 ${overHero ? "drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]" : ""}`}
              />
            </Link>
          </div>

          <div className="flex items-center gap-5 text-sm font-medium md:gap-7">
            <Link href="/offers" className="hidden hover:opacity-70 lg:inline">{t("Offers")}</Link>
            <Link href="/contact" className="hidden hover:opacity-70 lg:inline">{t("Contact")}</Link>
            <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="hidden hover:opacity-70 md:inline" dir="ltr">{site.phone}</a>
            <LanguagePicker />
            <Link
              href="/booking"
              className={`whitespace-nowrap rounded-full px-5 py-2.5 transition-colors md:px-6 ${
                overHero ? "bg-amber text-forest hover:bg-amber-light" : "bg-forest text-cream hover:bg-moss"
              }`}
            >
              {t("Book Now")}
            </Link>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-[60] bg-forest/50 backdrop-blur-sm"
              aria-hidden
            />
            <motion.nav
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              data-lenis-prevent
              aria-label={t("Main menu")}
              className="fixed inset-y-0 left-0 z-[70] flex w-full max-w-md flex-col overflow-y-auto bg-cream px-8 py-6 text-forest"
            >
              <div className="flex items-center justify-between">
                <Image src="/images/logo.png" alt={site.name} width={160} height={84} className="h-10 w-auto" />
                <button type="button" onClick={() => setOpen(false)} className="-mr-2 p-2" aria-label={t("Close menu")}>
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                    <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                  </svg>
                </button>
              </div>

              <ul className="mt-10 space-y-1">
                {[{ label: "Home", href: "/" }, ...navigation, { label: "Reviews", href: "/reviews" }, { label: "Contact", href: "/contact" }].map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`flex items-center justify-between border-b border-forest/10 py-3 font-display text-2xl transition-colors hover:text-leaf-deep ${
                        pathname === item.href ? "text-leaf-deep" : ""
                      }`}
                    >
                      {t(item.label)}
                      <span aria-hidden className="text-base rtl:rotate-180">→</span>
                    </Link>
                  </li>
                ))}
              </ul>

              <Link href="/booking" className="mt-8 rounded-full bg-amber px-6 py-3 text-center font-medium text-forest hover:bg-amber-light">
                {t("Book your stay")}
              </Link>

              <div className="mt-auto space-y-1 pt-10 text-sm text-muted">
                <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="block hover:text-forest">{site.phone}</a>
                <a href={`mailto:${site.email}`} className="block hover:text-forest">{site.email}</a>
                <a href={`https://wa.me/${site.whatsapp}`} className="block hover:text-forest">{t("WhatsApp us")}</a>
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
