"use client";

import { usePathname } from "next/navigation";

// Public-website parts (e.g. the footer) that are left out of the admin dashboard
export default function HideOnAdmin({ children }: { children: React.ReactNode }) {
  return usePathname().startsWith("/admin") ? null : <>{children}</>;
}
