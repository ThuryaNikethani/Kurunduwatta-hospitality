"use client";

import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import BookingBar from "./BookingBar";
import LeafFall from "./LeafFall";
import Emphasis from "@/components/ui/Emphasis";
import type { HomeContent } from "@/lib/types";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

const ease = [0.22, 1, 0.36, 1] as const;

// The 3D leaves need WebGL. Some browsers can't create it (graphics turned off,
// old phones, too many open tabs): then simpler CSS leaves fall instead.
class FallbackOnError extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function Leaves() {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  useEffect(() => setWebgl(hasWebGL()), []);
  if (webgl === null) return null;
  return webgl ? (
    <FallbackOnError fallback={<LeafFall />}>
      <HeroScene />
    </FallbackOnError>
  ) : (
    <LeafFall />
  );
}

// Full-screen hero: background photo with falling leaves, one short headline, and the
// booking search along the bottom edge. Once the search scrolls away, a slim copy sticks
// under the header (tablets and larger); phones get a single button instead.
export default function Hero({ eyebrow, title, photo, photoPosition }: HomeContent["hero"]) {
  const barSpot = useRef<HTMLDivElement>(null);
  const [sticky, setSticky] = useState(false);

  useEffect(() => {
    const el = barSpot.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setSticky(!entry.isIntersecting && entry.boundingClientRect.top < 0), {
      rootMargin: "-80px 0px 0px 0px",
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="theme-dark leaf-pattern relative flex min-h-svh flex-col overflow-hidden text-cream">
      {/* Background photo, falling tea leaves on top */}
      <div className="absolute inset-0">
        <Image
          src={photo}
          alt=""
          fill
          priority
          sizes="100vw"
          className={`object-cover ${photoPosition}`}
        />
        <div className="absolute inset-0 bg-forest/45" />
        <Leaves />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-forest/80 via-transparent to-forest/30" />

      <div className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center px-4 pt-28 pb-10 text-center md:px-8">
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 1 }} className="eyebrow mb-6">
          {eyebrow}
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 1.2, ease }}
          className="max-w-4xl font-display text-5xl leading-[1.05] md:text-8xl"
        >
          <Emphasis text={title} className="italic text-leaf" />
        </motion.h1>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9, duration: 1 }}
        className="relative mx-auto w-full max-w-7xl px-4 pb-8 md:px-8 md:pb-12"
      >
        <div ref={barSpot} className="hidden md:block">
          <BookingBar />
        </div>
        <Link
          href="/booking"
          className="block rounded-xl bg-amber py-4 text-center font-medium text-forest transition-colors hover:bg-amber-light md:hidden"
        >
          Check availability
        </Link>
      </motion.div>

      <AnimatePresence>
        {sticky && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed inset-x-0 top-[4.5rem] z-40 hidden md:block"
          >
            <div className="mx-auto max-w-7xl px-4 pt-3 md:px-8">
              <BookingBar compact />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
