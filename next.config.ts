import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  // Node-only libraries (email, database) - load at runtime instead of bundling
  serverExternalPackages: ["nodemailer", "@electric-sql/pglite", "postgres"],
  // The payment routes build PDF receipts with these fonts, read from disk
  outputFileTracingIncludes: {
    "/api/payments/**": ["./assets/fonts/receipt/*.ttf"],
  },
  // The cottages were listed in pairs before; old links go to the matching cottage.
  async redirects() {
    return ["double", "triple", "family"].flatMap((type) => [
      { source: `/stay/cottage-01-02-${type}`, destination: "/stay/cottage-01", permanent: true },
      { source: `/stay/cottage-03-04-${type}`, destination: "/stay/cottage-03", permanent: true },
    ]);
  },
  // Basic browser protections. No full Content-Security-Policy: it would also have to allow
  // the payment gateways' forms, the map, Turnstile and analytics.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" }, // no framing by other sites
          { key: "X-Frame-Options", value: "SAMEORIGIN" }, // the same, for older browsers
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, // payment links stay out of other sites' logs
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // Reception scans a guest's QR code with the camera on this page only (the last match wins)
      {
        source: "/admin/pos/guests",
        headers: [{ key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" }],
      },
    ];
  },
  experimental: {
    agentUpgrade: "security", // only remind about upgrades that fix security issues
  },
};

export default nextConfig;
