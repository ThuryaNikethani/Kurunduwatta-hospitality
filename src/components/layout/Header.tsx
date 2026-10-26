"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { navigation, site } from "@/lib/site";

export default function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-forest/10 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-8">
        <Link href="/" onClick={() => setOpen(false)}>
          <Image src="/images/logo.png" alt={site.name} width={160} height={84} priority className="h-12 w-auto md:h-14" />
        </Link>

        <nav className="hidden gap-7 whitespace-nowrap text-xs uppercase tracking-[0.18em] text-forest xl:flex">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className="transition-colors hover:text-amber-deep">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <Link href="/booking" className="hidden whitespace-nowrap bg-forest px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-cream transition-colors hover:bg-moss md:inline-block">
            Book Now
          </Link>
          <button onClick={() => setOpen(!open)} className="text-xs uppercase tracking-[0.2em] text-forest xl:hidden" aria-expanded={open}>
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex h-[calc(100svh-4.5rem)] flex-col items-center justify-center gap-5 bg-cream font-display text-3xl text-forest xl:hidden"
          >
            {[...navigation, { label: "Book Now", href: "/booking" }].map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="hover:text-amber-deep">
                {item.label}
              </Link>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
