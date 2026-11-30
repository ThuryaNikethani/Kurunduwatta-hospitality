"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const links = [
  { href: "/admin", label: "Bookings" },
  { href: "/admin/calendar", label: "Occupancy calendar" },
  { href: "/admin/new", label: "+ Add booking / block" },
  { href: "/admin/walk-in", label: "+ Walk-in guest" },
  { href: "/admin/check-in", label: "Check-in forms" },
  { href: "/admin/pos", label: "Guest orders" },
  { href: "/admin/pos/guests", label: "Guests staying now" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/prices", label: "Prices & offers" },
  { href: "/admin/homepage", label: "Homepage" },
  { href: "/admin/photos", label: "Photos" },
  { href: "/admin/staff", label: "Staff" },
];

export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <div className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-forest/10 pb-4">
      <nav className="flex flex-wrap gap-2 text-xs uppercase tracking-[0.2em]">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`border px-4 py-2 transition-colors ${
              pathname === l.href ? "border-forest bg-forest text-cream" : "border-forest/20 text-muted hover:border-forest/50"
            }`}
          >
            {l.label}
          </Link>
        ))}
      </nav>
      <button type="button" onClick={signOut} className="text-xs uppercase tracking-[0.2em] text-muted hover:text-forest">
        Sign out
      </button>
    </div>
  );
}
