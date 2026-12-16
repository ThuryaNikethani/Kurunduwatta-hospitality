import type { Metadata } from "next";
import { site } from "@/lib/site";
import { getFaqs } from "@/lib/site-content";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import ContactForm from "@/components/contact/ContactForm";
import { getSiteT } from "@/lib/i18n/site-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteT();
  return { title: t("Contact"), description: t("Get in touch with {name}.", { name: site.name }) };
}

export default async function ContactPage() {
  const [faqs, t] = await Promise.all([getFaqs(), getSiteT()]);

  return (
    <>
      <PageHero
        eyebrow={t("Contact")}
        title={t("Get in touch")}
        image="/images/stays/villa-lounge.jpg"
        intro={t("For bookings and enquiries, call or WhatsApp us, or send an email to our booking team.")}
      />
      <Container className="grid gap-16 py-24 md:grid-cols-2">
        <div>
          <ul className="space-y-6 text-lg">
            <li>
              <p className="eyebrow">{t("Address")}</p>
              <p className="mt-1">{t(site.location)}</p>
            </li>
            <li>
              <p className="eyebrow">{t("Email")}</p>
              <a href={`mailto:${site.email}`} className="mt-1 block hover:text-leaf-deep">{site.email}</a>
              <a href={`mailto:${site.bookingEmail}`} className="mt-1 block hover:text-leaf-deep">{site.bookingEmail}</a>
            </li>
            <li>
              <p className="eyebrow">{t("Phone")}</p>
              <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="mt-1 block hover:text-leaf-deep" dir="ltr">{site.phone}</a>
              <a href={`tel:${site.phone2.replace(/\s/g, "")}`} className="mt-1 block hover:text-leaf-deep" dir="ltr">{site.phone2}</a>
            </li>
          </ul>
          <a
            href={`https://wa.me/${site.whatsapp}`}
            className="mt-10 inline-block rounded-full bg-leaf px-8 py-3 text-[0.95rem] font-medium text-forest transition-colors hover:bg-amber"
          >
            {t("Chat on WhatsApp")}
          </a>
        </div>

        <ContactForm />
      </Container>

      <section className="bg-mist py-24">
        <Container className="max-w-3xl">
          <p className="eyebrow mb-4">{t("FAQ")}</p>
          <h2 className="mb-10 font-display text-5xl">{t("Good to know")}</h2>
          <div className="divide-y divide-forest/10 rounded-2xl bg-cream px-6">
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
