import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import { getSiteI18n } from "@/lib/i18n/site-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getSiteI18n()).t("Terms & Conditions") };
}

// Policies from the Kurunduwatta Villa & Cottages property information report.
const policies = [
  { title: "Check-in & check-out", text: "Check-in is from 2:00 PM and check-out is at 12:00 PM (noon). Early check-in and late check-out are subject to availability, should be requested in advance, and additional charges may apply." },
  { title: "Deposit", text: "A 50% advance payment of the total booking amount is required to confirm the reservation. The remaining balance should be settled upon arrival / check-in." },
  { title: "Cancellation", text: "Once a booking is confirmed, it cannot be cancelled. Any advance payment or deposit made for the booking will be subject to the property's booking terms." },
  { title: "Payment methods", text: "Bank transfer, cash and card. Specific online payment options can be confirmed with Reception." },
  { title: "Children", text: "Children of all ages are welcome and may stay with their parents or guardians. No additional facilities or special arrangements are provided specifically for children. Any additional person charges applicable to the selected room or meal plan will apply." },
  { title: "Pets", text: "Pets are not allowed on the property." },
  { title: "Smoking", text: "Smoking is permitted in designated / outdoor areas. Guests are requested not to smoke inside guest rooms." },
  { title: "Alcohol", text: "Guests may consume alcohol brought from outside, subject to property rules. After 11:00 PM, the property will not provide services for parties or alcohol-related activities." },
  { title: "Minimum stay", text: "There is no specific minimum stay requirement unless otherwise stated for special periods or packages." },
  { title: "Packages & offers", text: "Package prices are subject to Management approval and require advance reservation. Final prices depend on room category, meal plan and package inclusions. All bookings are subject to the property's booking and payment policies." },
];

export default async function TermsPage() {
  const { t, language } = await getSiteI18n();
  return (
    <>
      <PageHero eyebrow={t("Legal")} title={t("Terms & Conditions")} />
      <Container className="max-w-3xl space-y-10 py-24 text-muted">
        {language !== "en" && (
          <p className="rounded-xl bg-mist/60 p-4 text-sm">{t("This page is a translation. If it differs from the English version, the English version applies.")}</p>
        )}
        {policies.map((p) => (
          <section key={p.title}>
            <h2 className="font-display text-3xl text-forest">{t(p.title)}</h2>
            <p className="mt-3 leading-relaxed">{t(p.text)}</p>
          </section>
        ))}
      </Container>
    </>
  );
}
