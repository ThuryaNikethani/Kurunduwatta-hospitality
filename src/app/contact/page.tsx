import type { Metadata } from "next";
import { site } from "@/lib/site";
import { getFaqs } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";

export const metadata: Metadata = {
  title: "Contact",
  description: `Get in touch with ${site.name}.`,
};

const fieldClass = "mt-2 w-full border-b border-forest/20 bg-transparent py-2 outline-none focus:border-leaf-deep";

export default async function ContactPage() {
  const faqs = await getFaqs();

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Get in touch"
        intro="For bookings and enquiries, call or WhatsApp us, or send an email to our booking team."
      />
      <Container className="grid gap-16 py-24 md:grid-cols-2">
        <div>
          <ul className="space-y-6 text-lg">
            <li>
              <p className="eyebrow">Address</p>
              <p className="mt-1">{site.location}</p>
            </li>
            <li>
              <p className="eyebrow">Email</p>
              <a href={`mailto:${site.email}`} className="mt-1 block hover:text-leaf-deep">{site.email}</a>
              <a href={`mailto:${site.bookingEmail}`} className="mt-1 block hover:text-leaf-deep">{site.bookingEmail}</a>
            </li>
            <li>
              <p className="eyebrow">Phone</p>
              <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="mt-1 block hover:text-leaf-deep">{site.phone}</a>
              <a href={`tel:${site.phone2.replace(/\s/g, "")}`} className="mt-1 block hover:text-leaf-deep">{site.phone2}</a>
            </li>
          </ul>
          <a
            href={`https://wa.me/${site.whatsapp}`}
            className="mt-10 inline-block bg-leaf px-8 py-3 text-sm uppercase tracking-[0.2em] text-forest transition-colors hover:bg-amber"
          >
            Chat on WhatsApp
          </a>
        </div>

        {/* Form submission (email / CRM) - to be wired up */}
        <form className="space-y-6">
          <label className="block">
            <span className="eyebrow">Name</span>
            <input name="name" className={fieldClass} />
          </label>
          <label className="block">
            <span className="eyebrow">Email</span>
            <input name="email" type="email" className={fieldClass} />
          </label>
          <div className="grid grid-cols-2 gap-6">
            <label className="block">
              <span className="eyebrow">Arrival</span>
              <input name="arrival" type="date" className={fieldClass} />
            </label>
            <label className="block">
              <span className="eyebrow">Guests</span>
              <input name="guests" type="number" min={1} defaultValue={2} className={fieldClass} />
            </label>
          </div>
          <label className="block">
            <span className="eyebrow">Message</span>
            <textarea name="message" rows={4} className={fieldClass} />
          </label>
          <button type="button" className="bg-forest px-8 py-3 text-sm uppercase tracking-[0.2em] text-cream transition-colors hover:bg-moss">
            Send enquiry
          </button>
        </form>
      </Container>

      <section className="bg-mist py-24">
        <Container className="max-w-3xl">
          <p className="eyebrow mb-4">FAQ</p>
          <h2 className="mb-10 font-display text-5xl">Good to know</h2>
          <div className="divide-y divide-forest/10 border-y border-forest/10">
            {faqs.map((faq) => (
              <details key={faq.question} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-2xl">
                  {faq.question}
                  <span className="text-amber-deep transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-muted">{faq.answer}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
