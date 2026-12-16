"use client";

import type { BookingConfirmation, GuestDetails } from "@/lib/booking";
import type { Stay } from "@/lib/types";
import { site } from "@/lib/site";
import { formatPrice } from "@/lib/pricing";
import Button from "@/components/ui/Button";
import LogoMark from "@/components/ui/LogoMark";
import PayButton from "@/components/payment/PayButton";
import { formatDate } from "./format";
import { useSiteT } from "@/components/i18n/SiteLanguage";
import Rich from "@/components/i18n/Rich";

// Step 5 - booking received.
export default function StepConfirmation({
  confirmation,
  stay,
  guest,
  checkIn,
  checkOut,
}: {
  confirmation: BookingConfirmation;
  stay: Stay;
  guest: GuestDetails;
  checkIn: string;
  checkOut: string;
}) {
  const { quote } = confirmation;
  const { t, locale } = useSiteT();

  return (
    <div className="mx-auto max-w-2xl text-center">
      <LogoMark className="mx-auto h-8" />
      <p className="eyebrow mt-8">{t("Booking request received")}</p>
      <h2 className="mt-4 font-display text-5xl md:text-6xl">{t("Thank you, {name}!", { name: guest.firstName })}</h2>
      <p className="mt-6 text-lg text-muted">
        <Rich
          text={t("We've received your request for the {stay} and emailed a copy to {email}. Our team will confirm availability by email.")}
          values={{ stay: <strong className="text-forest">{stay.name}</strong>, email: <strong className="text-forest">{guest.email}</strong> }}
        />
      </p>

      <div className="mt-10 border border-forest/15 bg-mist/50 p-8 text-start">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-forest/10 pb-4">
          <p className="eyebrow">{t("Reference")}</p>
          <p className="font-display text-3xl tracking-wider">{confirmation.reference}</p>
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          <Row label={t("Stay")} value={stay.name} />
          <Row label={t("Dates")} value={`${formatDate(checkIn, locale)} → ${formatDate(checkOut, locale)}`} />
          <Row label={t("Nights")} value={String(quote.nights)} />
          <Row label={t("Payment")} value={t(guest.payment === "deposit" ? "Card (50% advance)" : "Bank transfer (50% advance)")} />
          <Row label={t("Total")} value={formatPrice(quote.total)} />
        </dl>
      </div>

      {confirmation.payment && (
        <div className="theme-dark mt-8 bg-forest p-8 text-start text-cream">
          <p className="eyebrow">{t("Secure your booking")}</p>
          <p className="mt-3 font-display text-3xl">{t("Pay your 50% advance now")}</p>
          <p className="mt-2 text-sm text-cream/70">
            {t("USD {amount} by card on our secure payment page. The balance is settled on arrival.", { amount: (confirmation.payment.amountCents / 100).toFixed(2) })}
          </p>
          <div className="mt-6">
            <PayButton token={confirmation.payment.token} amountCents={confirmation.payment.amountCents} />
          </div>
          <p className="mt-4 text-xs text-cream/50">{t("Can't pay right now? Contact us on WhatsApp and our team will arrange it.")}</p>
        </div>
      )}

      <div className="mt-10 text-start">
        <h3 className="font-display text-3xl">{t("What happens next")}</h3>
        <ol className="mt-4 space-y-3 text-muted">
          <li>1. {t("Our team checks your request and confirms by email.")}</li>
          <li>2. {t(confirmation.payment ? "Pay the 50% advance by card (above) to secure your reservation." : "We'll email you the bank details for the 50% advance.")} {t("The balance is settled on arrival.")}</li>
          <li>3. {t("Arrange activities and your free Tea Factory visit with Reception during your stay.")}</li>
        </ol>
      </div>

      <div className="mt-12 flex flex-wrap justify-center gap-4">
        <Button href="/" variant="dark">{t("Back to home")}</Button>
        <Button href={`https://wa.me/${site.whatsapp}`} variant="outline">{t("WhatsApp us")}</Button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-end">{value}</dd>
    </div>
  );
}
