"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAdminT } from "./AdminLanguage";

type Item = { href: string; label: string };
type Group = { label: string; icon: string; href?: string; items?: Item[] };

// Main menus; the ones with sub menus open underneath when clicked
export const groups: Group[] = [
  { label: "Dashboard", icon: "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z", href: "/admin/dashboard" },
  {
    label: "Bookings",
    icon: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
    items: [
      { href: "/admin/bookings", label: "Bookings" },
      { href: "/admin/calendar", label: "Occupancy calendar" },
      { href: "/admin/new", label: "+ Add booking / block" },
      { href: "/admin/walk-in", label: "+ Walk-in guest" },
    ],
  },
  {
    label: "Guests",
    icon: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
    items: [
      { href: "/admin/check-in", label: "Check-in forms" },
      { href: "/admin/pos/guests", label: "Guests staying now" },
      { href: "/admin/pos", label: "Guest orders" },
      { href: "/admin/activities", label: "Activity times" },
    ],
  },
  { label: "Reports", icon: "M3 3v18h18M7 16v-4M12 16V8M17 16v-7", href: "/admin/reports" },
  {
    label: "Website",
    icon: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20",
    items: [
      { href: "/admin/reviews", label: "Reviews" },
      { href: "/admin/prices", label: "Prices & offers" },
      { href: "/admin/homepage", label: "Homepage" },
      { href: "/admin/menu", label: "Restaurant menu" },
      { href: "/admin/translations", label: "Translations" },
      { href: "/admin/photos", label: "Photos" },
    ],
  },
  { label: "Staff", icon: "M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM3 22a9 9 0 0 1 18 0", href: "/admin/staff" },
];

// The page's menu name, for the top bar
export function pageLabel(pathname: string) {
  for (const g of groups) {
    if (g.href === pathname) return g.label;
    const item = g.items?.find((i) => i.href === pathname);
    if (item) return item.label.replace(/^\+ /, "");
  }
  return null;
}

function Icon({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

// The admin menu inside the sidebar (see AdminShell)
export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useAdminT();
  // The group holding the page you're on starts open
  const [open, setOpen] = useState<string | null>(() => groups.find((g) => g.items?.some((i) => i.href === pathname))?.label ?? null);

  async function signOut() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.replace("/admin/login");
    router.refresh();
  }

  const row = "flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors";
  return (
    <div className="flex flex-1 flex-col">
      <nav className="flex flex-col gap-1" aria-label={t("Admin menu")}>
        {groups.map((g) => {
          if (g.href) {
            const active = pathname === g.href;
            return (
              <Link key={g.label} href={g.href} className={`${row} ${active ? "bg-leaf text-forest" : "text-cream/80 hover:bg-cream/10 hover:text-cream"}`}>
                <Icon d={g.icon} />
                {t(g.label)}
              </Link>
            );
          }
          const isOpen = open === g.label;
          const holdsPage = g.items!.some((i) => i.href === pathname);
          return (
            <div key={g.label}>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : g.label)}
                aria-expanded={isOpen}
                className={`${row} ${holdsPage ? "text-cream" : "text-cream/80"} hover:bg-cream/10 hover:text-cream`}
              >
                <Icon d={g.icon} />
                <span className="flex-1 text-left">{t(g.label)}</span>
                <Icon d="M6 9l6 6 6-6" className={`h-4 w-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
              </button>
              <div className={`grid transition-[grid-template-rows] duration-200 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <ul className="min-h-0 overflow-hidden">
                  <li className="ml-6 mt-1 mb-2 flex flex-col gap-0.5 border-l border-cream/15 pl-3">
                    {g.items!.map((i) => {
                      const active = pathname === i.href;
                      return (
                        <Link
                          key={i.href}
                          href={i.href}
                          tabIndex={isOpen ? 0 : -1}
                          className={`rounded-lg px-3 py-2 text-sm transition-colors ${
                            active ? "bg-leaf font-medium text-forest" : "text-cream/65 hover:bg-cream/10 hover:text-cream"
                          }`}
                        >
                          {t(i.label)}
                        </Link>
                      );
                    })}
                  </li>
                </ul>
              </div>
            </div>
          );
        })}
      </nav>
      <button type="button" onClick={signOut} className={`${row} mt-auto text-cream/60 hover:bg-cream/10 hover:text-cream`}>
        <Icon d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
        {t("Sign out")}
      </button>
    </div>
  );
}
