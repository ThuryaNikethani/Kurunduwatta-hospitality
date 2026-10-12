import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  // Node-only email library - load at runtime instead of bundling
  serverExternalPackages: ["nodemailer"],
};

export default nextConfig;
