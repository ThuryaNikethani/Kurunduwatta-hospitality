"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { navigation, site } from "@/lib/site";

export default function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 text-sand mix-blend-difference">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-6 md:px-8">
        <Link href="/" className="font-display text-2xl tracking-wide">
          {site.name}
        </Link>

        <nav className="hidden gap-8 text-xs uppercase tracking-[0.2em] lg:flex">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className="hover:text-gold">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <Link href="/booking" className="hidden border border-current px-5 py-2 text-xs uppercase tracking-[0.2em] md:inline-block">
            Book Now
          </Link>
          <button onClick={() => setOpen(!open)} className="text-xs uppercase tracking-[0.2em] lg:hidden" aria-expanded={open}>
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 -z-10 flex flex-col items-center justify-center gap-6 bg-ink font-display text-3xl lg:hidden"
          >
            {[...navigation, { label: "Book Now", href: "/booking" }].map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
                {item.label}
              </Link>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
