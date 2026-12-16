import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { site } from "@/lib/site";
import { fontClasses, metadataBase } from "@/lib/fonts";
import SmoothScroll from "@/components/providers/SmoothScroll";
import Analytics from "@/components/providers/Analytics";
import Header from "@/components/layout/Header";
import { getFeaturedOffer } from "@/lib/site-content";
import Footer from "@/components/layout/Footer";
import WhatsAppButton from "@/components/layout/WhatsAppButton";
import CookieNotice from "@/components/layout/CookieNotice";
import { SiteLanguageProvider } from "@/components/i18n/SiteLanguage";
import { hotelJsonLd } from "@/lib/seo";
import { isSiteLanguage, siteDir, siteLanguages } from "@/lib/i18n/site";
import { getSiteI18n, getSiteUiDictionary } from "@/lib/i18n/site-server";
import "../globals.css";

// English pages are built ahead; the other languages are built the first time someone opens them
export function generateStaticParams() {
  return [{ lang: "en" }];
}

export async function generateMetadata(): Promise<Metadata> {
  const { t, language } = await getSiteI18n();
  return {
    metadataBase,
    title: {
      default: `${site.name} | ${t("Luxury Villa & Hotel in Pitigala, Sri Lanka")}`,
      template: `%s | ${site.name}`,
    },
    description: t(site.tagline),
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: siteLanguages.find((l) => l.value === language)!.locale.replace("-", "_"),
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const language = await lang();
  if (!isSiteLanguage(language)) notFound();
  const [jsonLd, featured, dictionary] = await Promise.all([hotelJsonLd(), getFeaturedOffer(), getSiteUiDictionary(language)]);
  return (
    <html lang={language} dir={siteDir(language)} className={fontClasses}>
      {/* Browser extensions (e.g. Grammarly) add attributes to <body> before React loads */}
      <body suppressHydrationWarning>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <SiteLanguageProvider language={language} dictionary={dictionary}>
          <SmoothScroll>
            <Header featured={featured && { slug: featured.slug, title: featured.title, saving: featured.saving, featuredUntil: featured.featuredUntil }} />
            <main>{children}</main>
            <Footer />
          </SmoothScroll>
          <WhatsAppButton />
          <CookieNotice />
        </SiteLanguageProvider>
        <Analytics />
      </body>
    </html>
  );
}
