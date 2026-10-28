"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { motion } from "framer-motion";
import LogoMark from "@/components/ui/LogoMark";
import BookingBar from "./BookingBar";
import LeafFall from "./LeafFall";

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

// Full-screen hero: background video/3D scene, headline, booking search.
export default function Hero() {
  return (
    <section className="theme-dark leaf-pattern relative flex min-h-svh flex-col justify-end overflow-hidden text-cream">
      {/* Background: the villa at dusk, falling tea leaves on top */}
      <div className="absolute inset-0">
        <Image
          src="/images/gallery/villa-dusk-palms.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[78%_50%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-forest/95 via-forest/70 to-forest/20" />
        <Leaves />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-forest via-forest/30 to-transparent" />

      <div className="relative mx-auto w-full max-w-7xl px-4 pt-32 pb-24 md:px-8 md:pb-28">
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
          Wake up in the heart of a <span className="italic text-leaf">tea garden</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9, duration: 1 }}
          className="mt-6 max-w-xl text-lg text-cream/75"
        >
          Comfortable villa rooms and cottages within a living tea estate, with a free visit to the
          Athukorala Tea Factory to discover how Ceylon Tea is made.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, duration: 1 }} className="mt-12">
          <BookingBar />
        </motion.div>
      </div>
    </section>
  );
}
