import type { Metadata } from "next";
import { site } from "@/lib/site";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";

export const metadata: Metadata = {
  title: "Contact",
  description: `Get in touch with ${site.name}.`,
};

export default function ContactPage() {
  return (
    <>
      <PageHero eyebrow="Contact" title="Get in touch" />
      <Container className="grid gap-16 py-24 md:grid-cols-2">
        <div className="space-y-4 text-lg">
          <p>{site.location}</p>
          <p>{site.email}</p>
          <p>{site.phone}</p>
          {/* WhatsApp link - to be added */}
        </div>

        {/* Form submission (email / CRM) - to be wired up */}
        <form className="space-y-6">
          {["Name", "Email", "Phone"].map((label) => (
            <label key={label} className="block">
              <span className="eyebrow">{label}</span>
              <input className="mt-2 w-full border-b border-ink/20 bg-transparent py-2 outline-none focus:border-gold" />
            </label>
          ))}
          <label className="block">
            <span className="eyebrow">Message</span>
            <textarea rows={4} className="mt-2 w-full border-b border-ink/20 bg-transparent py-2 outline-none focus:border-gold" />
          </label>
          <button type="button" className="bg-ink px-8 py-3 text-sm uppercase tracking-[0.2em] text-sand">
            Send enquiry
          </button>
        </form>
      </Container>
    </>
  );
}
