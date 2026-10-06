"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import LogoMark from "@/components/ui/LogoMark";
import BookingBar from "./BookingBar";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

const ease = [0.22, 1, 0.36, 1] as const;

// Full-screen hero: background video/3D scene, headline, booking search.
export default function Hero() {
  return (
    <section className="theme-dark leaf-pattern relative flex min-h-svh flex-col justify-end overflow-hidden text-cream">
      {/* Background: replace with Cloudinary hero video of the tea garden later */}
      <div className="absolute inset-0">
        <HeroScene />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-forest via-forest/40 to-transparent" />

      <div className="relative mx-auto w-full max-w-7xl px-4 pt-32 pb-12 md:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 1 }}>
          <LogoMark className="mb-8 h-6" />
          <p className="eyebrow mb-6">Tea Garden Hotel · Pitigala, Sri Lanka</p>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 1.2, ease }}
          className="max-w-4xl font-display text-5xl leading-[1.05] md:text-8xl"
        >
          Wake up among <span className="italic text-leaf">tea</span> &amp; <span className="italic text-amber">cinnamon</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9, duration: 1 }}
          className="mt-6 max-w-xl text-lg text-cream/75"
        >
          A boutique villa hidden in the green hills of Galle District — private villas, slow mornings
          and Sri Lankan hospitality, an hour from the south coast.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, duration: 1 }} className="mt-12">
          <BookingBar />
        </motion.div>
      </div>
    </section>
  );
}
