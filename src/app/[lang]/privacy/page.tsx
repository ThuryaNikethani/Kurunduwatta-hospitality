import type { Metadata } from "next";
import { site } from "@/lib/site";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import { getSiteI18n } from "@/lib/i18n/site-server";
import { localDate } from "@/lib/i18n/dates";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getSiteI18n();
  return { title: t("Privacy Policy"), description: t("How {name} collects, uses and protects your personal information.", { name: site.name }) };
}

const EFFECTIVE_DATE = "2026-10-12"; // shown in the visitor's language: "12 October 2026"

// Describes what this website actually collects (booking, contact, review and feedback forms).
// Please have the management of Athukorala Group (Pvt) Ltd review before launch.
const sections: { title: string; text?: string; items?: [string, string][] }[] = [
  {
    title: "1. Information we collect",
    text: "We only collect personal information that you choose to give us when you send a booking request, an enquiry, a review or feedback through this website, or when you contact us by phone, WhatsApp or email. Depending on what you send us, this may include:",
    items: [
      ["Contact details", "Your name, email address, phone or WhatsApp number and country."],
      ["Booking details", "Check-in and check-out dates, number of adults and children, the room, villa or cottage you choose, extras and activities, estimated arrival time, your preferred payment method and any special requests (for example dietary or accessibility needs)."],
      ["Enquiries", "The message you send us through the contact form, with your preferred arrival date and number of guests."],
      ["Reviews and feedback", "Your rating, review or feedback text, the month you stayed, trip type, room and booking reference, if you provide them."],
      ["Payments", "This website does not collect or store card numbers. Payments are made by bank transfer, cash or card directly with the property. If online payment is added in the future, card details will be handled only by a secure payment provider."],
    ],
  },
  {
    title: "2. How we use your information",
    items: [
      ["To manage your booking", "To check availability, confirm your reservation, arrange your 50% advance payment and prepare for your arrival."],
      ["To reply to you", "To answer your enquiries and send you confirmations and copies of the requests you make on this website."],
      ["To publish reviews", "Public reviews are published on this website only after you agree, and only show your name, country and review. Your email address is never published."],
      ["To improve our service", "Private feedback is read only by our team and used to improve your stay and the stays of future guests."],
      ["To meet legal requirements", "Including guest registration and record keeping required by the laws of Sri Lanka."],
    ],
  },
  {
    title: "3. Will your information be shared?",
    text: "We do not sell or rent your personal information. We only share it when it is needed to provide our services or required by law, with:",
    items: [
      ["Our team", "Staff of Kurunduwatta Villa & Cottages and Athukorala Group (Pvt) Ltd who handle bookings, enquiries and guest services."],
      ["Service providers", "The companies that host this website and deliver our emails, which process information only on our behalf."],
      ["Authorities", "When we are required to by law, for example for guest registration."],
    ],
  },
  {
    title: "4. Third-party services, cookies and tracking",
    text: "This website does not use advertising cookies. Some features use services from other companies, which have their own privacy policies:",
    items: [
      ["Google Maps", "The map on our website is provided by Google, which may collect information such as your IP address when the map loads."],
      ["WhatsApp", "If you contact us through WhatsApp, your messages are handled by WhatsApp (Meta)."],
      ["Spam protection", "Our booking, contact and review forms may use Cloudflare Turnstile to check that a real person is sending them. It processes technical information such as your IP address and browser details for this check only."],
      ["Online payments", "Card payments are handled on the secure page of our payment provider. We never see or store your full card details."],
      ["Analytics", "If we use website analytics (such as Google Analytics) to understand how visitors use the site, it collects anonymous usage information. Analytics cookies are only used if you accept them in the cookie notice, and you can change your choice at any time with \"Cookie settings\" at the bottom of every page."],
    ],
  },
  {
    title: "5. How long we keep your information",
    text: "We keep your personal information only for as long as we need it for the purposes in this policy, for example to manage your stay and answer your questions, or for longer when the law requires it (such as tax, accounting or guest registration records). After that, we delete or anonymise it.",
  },
  {
    title: "6. How we protect your information",
    text: "We take reasonable steps to keep your information safe, including using secure (HTTPS) connections on this website and limiting access to the people who need it. However, no method of sending or storing information online is completely secure.",
  },
  {
    title: "7. Your rights",
    text: "In line with Sri Lanka's Personal Data Protection Act, No. 9 of 2022, you can ask us to tell you what personal information we hold about you, to correct it, or to delete it, unless we must keep it by law. You can also withdraw your consent for a published review at any time and we will remove it. To make a request, contact us using the details below.",
  },
  {
    title: "8. Children",
    text: "Our booking and contact forms are intended for adults. Children's details are only collected as part of a booking made by a parent or guardian.",
  },
  {
    title: "9. Changes to this policy",
    text: "We may update this policy from time to time. The latest version will always be on this page, with the date it takes effect.",
  },
];

export default async function PrivacyPage() {
  const { t, language, locale } = await getSiteI18n();
  return (
    <>
      <PageHero
        eyebrow={t("Legal")}
        title={t("Privacy Policy")}
        intro={t("Effective date: {date}. {name} is operated by Athukorala Group (Pvt) Ltd. We are committed to protecting your personal information and your right to privacy.", { date: localDate(new Date(`${EFFECTIVE_DATE}T00:00:00Z`), locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }), name: site.name })}
      />
      <Container className="max-w-3xl space-y-12 py-24 text-muted">
        {language !== "en" && (
          <p className="rounded-xl bg-mist/60 p-4 text-sm">{t("This page is a translation. If it differs from the English version, the English version applies.")}</p>
        )}
        <p className="text-lg leading-relaxed">
          {t("This policy explains what information we collect when you use this website or contact us, how we use it, and the choices you have. It applies to all information collected through this website and our booking, enquiry and review services.")}
        </p>

        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="font-display text-3xl text-forest">{t(section.title)}</h2>
            {section.text && <p className="mt-3 leading-relaxed">{t(section.text)}</p>}
            {section.items && (
              <ul className="mt-4 space-y-3">
                {section.items.map(([label, text]) => (
                  <li key={label} className="flex gap-3 leading-relaxed">
                    <span className="mt-2 h-2 w-2 shrink-0 bg-leaf" />
                    <span>
                      <strong className="text-forest">{t(label)}:</strong> {t(text)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <section className="border-s-2 border-leaf-deep bg-mist/50 p-8">
          <h2 className="font-display text-3xl text-forest">{t("Contact us")}</h2>
          <p className="mt-3 leading-relaxed">{t("If you have any questions about this policy or your personal information, please contact us:")}</p>
          <ul className="mt-4 space-y-1">
            <li>
              <strong className="text-forest">{site.name}</strong> (Athukorala Group (Pvt) Ltd)
            </li>
            <li>{t(site.location)}</li>
            <li>
              {t("Email")}:{" "}
              <a href={`mailto:${site.email}`} className="underline hover:text-leaf-deep">
                {site.email}
              </a>
            </li>
            <li>
              {t("Phone")}:{" "}
              <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="underline hover:text-leaf-deep" dir="ltr">
                {site.phone}
              </a>
            </li>
          </ul>
        </section>
      </Container>
    </>
  );
}
