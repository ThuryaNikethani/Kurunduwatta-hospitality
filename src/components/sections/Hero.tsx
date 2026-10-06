"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { site } from "@/lib/site";
import BookingBar from "./BookingBar";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

// Full-screen hero: background video/3D scene, headline, booking search.
export default function Hero() {
  return (
    <section className="relative flex min-h-svh flex-col justify-end overflow-hidden bg-ink text-sand">
      {/* Background: replace with Cloudinary hero video later */}
      <div className="absolute inset-0 opacity-70">
        <HeroScene />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />

      <div className="relative mx-auto w-full max-w-7xl px-4 pb-12 md:px-8">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 1 }}
          className="eyebrow mb-6"
        >
          Pitigala · Sri Lanka
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-4xl font-display text-5xl leading-[1.05] md:text-8xl"
        >
          {site.name}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9, duration: 1 }}
          className="mt-6 max-w-xl text-lg text-sand/70"
        >
          {site.tagline}
        </motion.p>
        <div className="mt-12">
          <BookingBar />
        </div>
      </div>
    </section>
  );
}
