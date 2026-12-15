"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { site } from "@/lib/site";
import AdminNav, { pageLabel } from "./AdminNav";
import { AdminLanguageSwitch, useAdminT } from "./AdminLanguage";

// Pages used before signing in: no admin menu on these
const signedOutPages = ["/admin/login", "/admin/forgot-password", "/admin/reset-password"];

function SidebarTop({ onClose }: { onClose?: () => void }) {
  const { t } = useAdminT();
  return (
    <div className="mb-6 flex items-start justify-between gap-3 px-2">
      <Link href="/admin/dashboard">
        <Image src="/images/logo-light.png" alt={site.name} width={160} height={84} className="h-14 w-auto" />
        <p className="mt-3 text-xs uppercase tracking-[0.2em] text-cream/60">{t("Admin dashboard")}</p>
      </Link>
      {onClose && (
        <button type="button" onClick={onClose} aria-label={t("Close menu")} className="-mr-1 rounded-xl p-2 hover:bg-cream/10">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </div>
  );
}

// The admin dashboard's own frame, separate from the public website. On computers the admin
// menu stays open down the left; on phones and tablets the three-line button slides it in.
export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useAdminT();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (signedOutPages.some((p) => pathname.startsWith(p))) return <>{children}</>;

  const label = pageLabel(pathname);
  const title = label ? t(label) : null;
  return (
    <div className="admin-ui min-h-svh bg-mist lg:flex">
      {/* Computers: always open */}
      <aside
        id="admin-sidebar-fixed"
        data-lenis-prevent
        className="theme-dark sticky top-0 hidden h-svh w-64 shrink-0 flex-col overflow-y-auto bg-forest px-4 py-5 text-cream lg:flex print:hidden"
      >
        <SidebarTop />
        <AdminNav />
      </aside>

      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-40 border-b border-forest/10 bg-cream/85 backdrop-blur-md print:hidden">
          <div className="flex items-center gap-3 px-4 py-3 md:px-8">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={t("Open menu")}
              aria-expanded={open}
              aria-controls="admin-sidebar"
              className="-ml-2 rounded-xl p-2 text-forest hover:bg-forest/5 lg:hidden"
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="M3 6h18M3 12h18M3 18h18" strokeLinecap="round" />
              </svg>
            </button>
            <Link href="/admin/dashboard" className="shrink-0 lg:hidden">
              <Image src="/images/logo.png" alt={site.name} width={160} height={84} priority className="h-10 w-auto md:h-11" />
            </Link>
            <div className="min-w-0 border-l border-forest/15 pl-3 lg:border-l-0 lg:pl-0">
              <p className="truncate text-[11px] uppercase tracking-[0.2em] text-muted">{t("Admin dashboard")}</p>
              {title && <p className="truncate font-display text-lg leading-tight text-forest">{title}</p>}
            </div>
            <AdminLanguageSwitch className="ml-auto shrink-0" />
          </div>
        </div>

        {/* The pages leave room for the public site's header; there is none here.
            Only the page fades in on each move - the menu stays still. */}
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="admin-main [&>section]:pt-10"
        >
          {children}
        </motion.div>
      </div>

      {/* Phones and tablets: slides in from the three-line button */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-[60] bg-forest/50 backdrop-blur-sm lg:hidden print:hidden"
              aria-hidden
            />
            <motion.aside
              id="admin-sidebar"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              data-lenis-prevent
              className="theme-dark fixed inset-y-0 left-0 z-[70] flex w-full max-w-xs flex-col overflow-y-auto bg-forest px-4 py-5 text-cream shadow-2xl lg:hidden print:hidden"
            >
              <SidebarTop onClose={() => setOpen(false)} />
              <AdminNav />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
