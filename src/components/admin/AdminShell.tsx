"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/lib/site";
import AdminNav from "./AdminNav";

// Pages used before signing in: no admin menu on these
const signedOutPages = ["/admin/login", "/admin/forgot-password", "/admin/reset-password"];

// The admin dashboard's own frame, separate from the public website: the admin menu in a
// sidebar on the left (a Menu button opens it on phones), the page on the right.
export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  if (signedOutPages.some((p) => pathname.startsWith(p))) return <>{children}</>;

  const brand = (
    <div className="px-4">
      <p className="font-display text-xl uppercase tracking-[0.12em] text-amber">{site.name}</p>
      <p className="text-xs uppercase tracking-[0.2em] text-cream/60">Admin dashboard</p>
    </div>
  );

  return (
    <div className="min-h-svh bg-mist lg:flex">
      {/* Phones and tablets: a bar with the Menu button */}
      <div className="theme-dark sticky top-0 z-40 flex items-center justify-between bg-forest px-4 py-3 text-cream lg:hidden print:hidden">
        {brand}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="admin-sidebar"
          className="border border-cream/30 px-3 py-1.5 text-xs uppercase tracking-[0.2em]"
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>

      <aside
        id="admin-sidebar"
        className={`theme-dark bg-forest text-cream print:hidden lg:sticky lg:top-0 lg:block lg:h-svh lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:py-8 ${
          open ? "block pb-6" : "hidden"
        }`}
      >
        <div className="mb-8 hidden lg:block">{brand}</div>
        <AdminNav />
      </aside>

      {/* The pages leave room for the public site's header; there is none here */}
      <div className="min-w-0 flex-1 [&>section]:pt-10">{children}</div>
    </div>
  );
}
