import type { BookingConfirmation, GuestDetails } from "@/lib/booking";
import type { Stay } from "@/lib/types";
import { site } from "@/lib/site";
import { formatPrice } from "@/lib/pricing";
import Button from "@/components/ui/Button";
import LogoMark from "@/components/ui/LogoMark";
import { formatDate } from "./format";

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

  return (
    <div className="mx-auto max-w-2xl text-center">
      <LogoMark className="mx-auto h-8" />
      <p className="eyebrow mt-8">Booking request received</p>
      <h2 className="mt-4 font-display text-5xl md:text-6xl">Thank you, {guest.firstName}!</h2>
      <p className="mt-6 text-lg text-muted">
        We've received your request for the <strong className="text-forest">{stay.name}</strong> and emailed a copy
        to <strong className="text-forest">{guest.email}</strong>. Our team will confirm availability by email.
      </p>

      <div className="mt-10 border border-forest/15 bg-mist/50 p-8 text-left">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-forest/10 pb-4">
          <p className="eyebrow">Reference</p>
          <p className="font-display text-3xl tracking-wider">{confirmation.reference}</p>
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          <Row label="Stay" value={stay.name} />
          <Row label="Dates" value={`${formatDate(checkIn)} → ${formatDate(checkOut)}`} />
          <Row label="Nights" value={String(quote.nights)} />
          <Row label="Payment" value={guest.payment === "deposit" ? "Card — 50% advance" : "Bank transfer — 50% advance"} />
          <Row label="Total" value={formatPrice(quote.total)} />
        </dl>
      </div>

      <div className="mt-10 text-left">
        <h3 className="font-display text-3xl">What happens next</h3>
        <ol className="mt-4 space-y-3 text-muted">
          <li>1. Our team checks your request and confirms by email.</li>
          <li>2. Pay the 50% advance to confirm your reservation — the balance is settled on arrival.</li>
          <li>3. Arrange activities and your free Tea Factory visit with Reception during your stay.</li>
        </ol>
      </div>

      <div className="mt-12 flex flex-wrap justify-center gap-4">
        <Button href="/" variant="dark">Back to home</Button>
        <Button href={`https://wa.me/${site.whatsapp}`} variant="outline">WhatsApp us</Button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}
