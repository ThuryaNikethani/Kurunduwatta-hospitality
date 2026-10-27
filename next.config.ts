import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  // Node-only libraries (email, database) - load at runtime instead of bundling
  serverExternalPackages: ["nodemailer", "@electric-sql/pglite", "postgres"],
  experimental: {
    agentUpgrade: "security", // only remind about upgrades that fix security issues
  },
};

export default nextConfig;
