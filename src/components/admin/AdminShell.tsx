"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { site } from "@/lib/site";
import AdminNav, { pageLabel } from "./AdminNav";

// Pages used before signing in: no admin menu on these
const signedOutPages = ["/admin/login", "/admin/forgot-password", "/admin/reset-password"];

// The admin dashboard's own frame, separate from the public website: a top bar with the menu
// button (three lines, like the website's) that slides the admin menu in from the left.
export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (signedOutPages.some((p) => pathname.startsWith(p))) return <>{children}</>;

  const title = pageLabel(pathname);
  return (
    <div className="admin-ui min-h-svh bg-mist">
      <div className="sticky top-0 z-40 border-b border-forest/10 bg-cream/85 backdrop-blur-md print:hidden">
        <div className="flex items-center gap-3 px-4 py-3 md:px-8">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="admin-sidebar"
            className="-ml-2 rounded-xl p-2 text-forest hover:bg-forest/5"
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M3 6h18M3 12h18M3 18h18" strokeLinecap="round" />
            </svg>
          </button>
          <Link href="/admin/dashboard" className="shrink-0">
            <Image src="/images/logo.png" alt={site.name} width={160} height={84} priority className="h-10 w-auto md:h-11" />
          </Link>
          <div className="min-w-0 border-l border-forest/15 pl-3">
            <p className="truncate text-[11px] uppercase tracking-[0.2em] text-muted">Admin dashboard</p>
            {title && <p className="truncate font-display text-lg leading-tight text-forest">{title}</p>}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-[60] bg-forest/50 backdrop-blur-sm print:hidden"
              aria-hidden
            />
            <motion.aside
              id="admin-sidebar"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              data-lenis-prevent
              className="theme-dark fixed inset-y-0 left-0 z-[70] flex w-full max-w-xs flex-col overflow-y-auto bg-forest px-4 py-5 text-cream shadow-2xl print:hidden"
            >
              <div className="mb-6 flex items-start justify-between gap-3 px-2">
                <div>
                  <Image src="/images/logo-light.png" alt={site.name} width={160} height={84} className="h-14 w-auto" />
                  <p className="mt-3 text-xs uppercase tracking-[0.2em] text-cream/60">Admin dashboard</p>
                </div>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="-mr-1 rounded-xl p-2 hover:bg-cream/10">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                    <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
              <AdminNav />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* The pages leave room for the public site's header; there is none here */}
      <div className="admin-main [&>section]:pt-10">{children}</div>
    </div>
  );
}
