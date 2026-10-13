import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  // Node-only libraries (email, database) - load at runtime instead of bundling
  serverExternalPackages: ["nodemailer", "@electric-sql/pglite", "postgres"],
};

export default nextConfig;
