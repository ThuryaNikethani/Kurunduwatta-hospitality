import Link from "next/link";
import { navigation, site } from "@/lib/site";
import Container from "@/components/ui/Container";
import LogoMark from "@/components/ui/LogoMark";
import { CookieSettingsLink } from "./CookieNotice";
import { getSiteT } from "@/lib/i18n/site-server";

export default async function Footer() {
  const t = await getSiteT();
  return (
    <footer className="theme-dark bg-forest py-20 text-cream">
      <Container className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
        <div className="md:col-span-2">
          <LogoMark className="h-8" />
          <p className="mt-6 font-display text-3xl uppercase tracking-[0.12em] text-amber">{site.name}</p>
          <p className="font-display text-xl italic text-cream/80">{t("Tea garden hotel")}</p>
          <p className="mt-6 max-w-sm text-cream/60">{t(site.tagline)}.</p>
          <p className="mt-4 text-sm text-cream/60">{t(site.location)}</p>
        </div>

        <div>
          <p className="eyebrow mb-4">{t("Explore")}</p>
          <ul className="space-y-2 text-sm">
            {navigation.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-leaf">{t(item.label)}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="eyebrow mb-4">{t("Contact")}</p>
          <ul className="space-y-2 text-sm">
            <li><a href={`mailto:${site.email}`} className="break-all hover:text-leaf">{site.email}</a></li>
            <li><a href={`tel:${site.phone.replace(/\s/g, "")}`} className="hover:text-leaf" dir="ltr">{site.phone}</a></li>
            <li><a href={`https://wa.me/${site.whatsapp}`} className="hover:text-leaf">{t("WhatsApp us")}</a></li>
            <li><Link href="/contact" className="hover:text-leaf">{t("Enquiry form")}</Link></li>
            <li><Link href="/reviews" className="hover:text-leaf">{t("Guest reviews")}</Link></li>
            <li><Link href="/reviews/write?type=feedback" className="hover:text-leaf">{t("Send feedback")}</Link></li>
          </ul>
          <p className="eyebrow mt-8 mb-4">{t("Follow")}</p>
          <div className="flex gap-4 text-sm">
            <a href={site.socials.facebook} target="_blank" rel="noreferrer" className="hover:text-leaf">Facebook</a>
          </div>
        </div>
      </Container>

      <Container className="mt-16 flex flex-col justify-between gap-4 border-t border-cream/10 pt-8 text-xs text-cream/40 md:flex-row">
        <p>© {new Date().getFullYear()} {site.name}. {t("All rights reserved.")}</p>
        <div className="flex gap-6">
          <Link href="/privacy" className="hover:text-leaf">{t("Privacy")}</Link>
          <Link href="/terms" className="hover:text-leaf">{t("Terms")}</Link>
          <CookieSettingsLink className="hover:text-leaf" />
        </div>
      </Container>
    </footer>
  );
}
