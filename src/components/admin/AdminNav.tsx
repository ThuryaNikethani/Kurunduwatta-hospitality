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

// The admin menu, shown down the admin sidebar (see AdminShell)
export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex flex-col gap-1 text-xs uppercase tracking-[0.2em]">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`px-4 py-2.5 transition-colors ${
              pathname === l.href ? "bg-leaf text-forest" : "text-cream/75 hover:bg-cream/10 hover:text-cream"
            }`}
          >
            {l.label}
          </Link>
        ))}
      </nav>
      <button type="button" onClick={signOut} className="px-4 text-left text-xs uppercase tracking-[0.2em] text-cream/60 hover:text-cream">
        Sign out
      </button>
    </div>
  );
}
