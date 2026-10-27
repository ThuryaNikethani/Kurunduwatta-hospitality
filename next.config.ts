import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  // Node-only libraries (email, database) - load at runtime instead of bundling
  serverExternalPackages: ["nodemailer", "@electric-sql/pglite", "postgres"],
  // The cottages were listed in pairs before; old links go to the matching cottage.
  async redirects() {
    return ["double", "triple", "family"].flatMap((type) => [
      { source: `/stay/cottage-01-02-${type}`, destination: "/stay/cottage-01", permanent: true },
      { source: `/stay/cottage-03-04-${type}`, destination: "/stay/cottage-03", permanent: true },
    ]);
  },
  experimental: {
    agentUpgrade: "security", // only remind about upgrades that fix security issues
  },
};

export default nextConfig;
