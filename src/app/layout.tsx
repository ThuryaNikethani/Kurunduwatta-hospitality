import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { site } from "@/lib/site";
import SmoothScroll from "@/components/providers/SmoothScroll";
import Analytics from "@/components/providers/Analytics";
import Header from "@/components/layout/Header";
import { getFeaturedOffer } from "@/lib/cms";
import Footer from "@/components/layout/Footer";
import HideOnAdmin from "@/components/layout/HideOnAdmin";
import WhatsAppButton from "@/components/layout/WhatsAppButton";
import CookieNotice from "@/components/layout/CookieNotice";
import { hotelJsonLd } from "@/lib/seo";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-cormorant",
});

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: `${site.name} | Luxury Villa & Hotel in Pitigala, Sri Lanka`,
    template: `%s | ${site.name}`,
  },
  description: site.tagline,
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [jsonLd, featured] = await Promise.all([hotelJsonLd(), getFeaturedOffer()]);
  return (
    <html lang="en" className={`${cormorant.variable} ${inter.variable}`}>
      {/* Browser extensions (e.g. Grammarly) add attributes to <body> before React loads */}
      <body suppressHydrationWarning>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <SmoothScroll>
          <Header featured={featured && { slug: featured.slug, title: featured.title, saving: featured.saving, featuredUntil: featured.featuredUntil }} />
          <main>{children}</main>
          <HideOnAdmin>
            <Footer />
          </HideOnAdmin>
        </SmoothScroll>
        <WhatsAppButton />
        <CookieNotice />
        <Analytics />
      </body>
    </html>
  );
}
