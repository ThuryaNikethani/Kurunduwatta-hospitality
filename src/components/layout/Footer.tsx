import Link from "next/link";
import { navigation, site } from "@/lib/site";
import Container from "@/components/ui/Container";
import LogoMark from "@/components/ui/LogoMark";

export default function Footer() {
  return (
    <footer className="theme-dark bg-forest py-20 text-cream">
      <Container className="grid gap-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <LogoMark className="h-8" />
          <p className="mt-6 font-display text-3xl uppercase tracking-[0.12em] text-amber">{site.name}</p>
          <p className="font-display text-xl italic text-cream/80">Tea garden hotel</p>
          <p className="mt-6 max-w-sm text-cream/60">{site.tagline}.</p>
          <p className="mt-4 text-sm text-cream/60">{site.location}</p>
        </div>

        <div>
          <p className="eyebrow mb-4">Explore</p>
          <ul className="space-y-2 text-sm">
            {navigation.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-leaf">{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="eyebrow mb-4">Contact</p>
          <ul className="space-y-2 text-sm">
            <li><a href={`mailto:${site.email}`} className="hover:text-leaf">{site.email}</a></li>
            <li><a href={`tel:${site.phone.replace(/\s/g, "")}`} className="hover:text-leaf">{site.phone}</a></li>
            <li><a href={`https://wa.me/${site.whatsapp}`} className="hover:text-leaf">WhatsApp us</a></li>
            <li><Link href="/contact" className="hover:text-leaf">Enquiry form</Link></li>
            <li><Link href="/reviews" className="hover:text-leaf">Guest reviews</Link></li>
            <li><Link href="/reviews/write?type=feedback" className="hover:text-leaf">Send feedback</Link></li>
          </ul>
          <p className="eyebrow mt-8 mb-4">Follow</p>
          <div className="flex gap-4 text-sm">
            <a href={site.socials.instagram} className="hover:text-leaf">Instagram</a>
            <a href={site.socials.facebook} className="hover:text-leaf">Facebook</a>
            <a href={site.socials.tripadvisor} className="hover:text-leaf">Tripadvisor</a>
          </div>
        </div>
      </Container>

      <Container className="mt-16 flex flex-col justify-between gap-4 border-t border-cream/10 pt-8 text-xs text-cream/40 md:flex-row">
        <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
        <div className="flex gap-6">
          <Link href="/privacy" className="hover:text-leaf">Privacy</Link>
          <Link href="/terms" className="hover:text-leaf">Terms</Link>
        </div>
      </Container>
    </footer>
  );
}
