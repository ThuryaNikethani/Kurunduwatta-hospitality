import Link from "next/link";
import { navigation, site } from "@/lib/site";
import Container from "@/components/ui/Container";

export default function Footer() {
  return (
    <footer className="bg-ink py-20 text-sand">
      <Container className="grid gap-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="font-display text-3xl">{site.name}</p>
          <p className="mt-3 text-sand/60">{site.tagline}</p>
          <p className="mt-6 text-sm text-sand/60">{site.location}</p>
        </div>

        <div>
          <p className="eyebrow mb-4">Explore</p>
          <ul className="space-y-2 text-sm">
            {navigation.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-gold">{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="eyebrow mb-4">Contact</p>
          <ul className="space-y-2 text-sm">
            <li>{site.email}</li>
            <li>{site.phone}</li>
            <li><Link href="/contact" className="hover:text-gold">Enquiry form</Link></li>
          </ul>
          {/* Newsletter signup - to be added */}
        </div>
      </Container>

      <Container className="mt-16 flex flex-col justify-between gap-4 border-t border-sand/10 pt-8 text-xs text-sand/40 md:flex-row">
        <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
        <div className="flex gap-6">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
      </Container>
    </footer>
  );
}
