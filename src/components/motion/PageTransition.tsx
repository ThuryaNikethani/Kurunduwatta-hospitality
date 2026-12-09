"use client";

import { motion } from "framer-motion";
import { usePathname } from "next/navigation";

// Framer Motion fade/slide used for each page entrance.
// Admin pages animate only their content (see AdminShell), so the admin menu stays still.
export default function PageTransition({ children }: { children: React.ReactNode }) {
  if (usePathname().startsWith("/admin")) return <>{children}</>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
