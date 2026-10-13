import Link from "next/link";
import type { GuestDetails } from "@/lib/booking";
import Turnstile from "@/components/forms/Turnstile";
import { ErrorMessage, Field, StepActions, inputClass } from "./fields";

// Step 4 - guest details, payment choice and terms.
export default function StepDetails({
  guest,
  acceptedTerms,
  error,
  busy,
  onChange,
  onAcceptTerms,
  onTurnstileToken,
  turnstileReset,
  onBack,
  onSubmit,
}: {
  guest: GuestDetails;
  acceptedTerms: boolean;
  error: string | null;
  busy: boolean;
  onChange: (guest: GuestDetails) => void;
  onAcceptTerms: (accepted: boolean) => void;
  onTurnstileToken: (token: string) => void;
  turnstileReset: number;
  onBack: () => void;
  onSubmit: () => void;
}) {
  const set = (key: keyof GuestDetails) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    onChange({ ...guest, [key]: e.target.value });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <h2 className="font-display text-4xl md:text-5xl">Your details</h2>
      <p className="mt-3 text-muted">We'll send your confirmation to this email address.</p>

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        <Field label="First name">
          <input required autoComplete="given-name" value={guest.firstName} onChange={set("firstName")} className={inputClass} />
        </Field>
        <Field label="Last name">
          <input required autoComplete="family-name" value={guest.lastName} onChange={set("lastName")} className={inputClass} />
        </Field>
        <Field label="Email">
          <input required type="email" autoComplete="email" value={guest.email} onChange={set("email")} className={inputClass} />
        </Field>
        <Field label="Phone / WhatsApp">
          <input required type="tel" autoComplete="tel" value={guest.phone} onChange={set("phone")} className={inputClass} />
        </Field>
        <Field label="Country">
          <input autoComplete="country-name" value={guest.country} onChange={set("country")} className={inputClass} />
        </Field>
        <Field label="Estimated arrival time">
          <select value={guest.arrivalTime} onChange={set("arrivalTime")} className={inputClass}>
            <option value="">Not sure yet</option>
            {["Before 12:00 PM", "12:00 to 2:00 PM", "2:00 to 5:00 PM", "5:00 to 8:00 PM", "After 8:00 PM"].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </Field>
        <Field label="Special requests" className="sm:col-span-2">
          <textarea
            rows={3}
            value={guest.requests}
            onChange={set("requests")}
            placeholder="Dietary needs, celebrations, cot for a baby…"
            className={`${inputClass} placeholder:text-muted/60`}
          />
        </Field>
      </div>

      <fieldset className="mt-12">
        <legend className="font-display text-3xl">Payment</legend>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {[
            { value: "pay-at-hotel", title: "Bank transfer", text: "Pay the 50% advance by bank transfer. We'll send the bank details. Balance on arrival." },
            { value: "deposit", title: "Card payment", text: "Pay the 50% advance by card on our secure payment page, straight after booking or later from the link in your email." },
          ].map((option) => (
            <label
              key={option.value}
              className={`flex cursor-pointer gap-4 border p-5 transition-colors ${
                guest.payment === option.value ? "border-leaf-deep bg-leaf/10" : "border-forest/15 hover:border-forest/40"
              }`}
            >
              <input
                type="radio"
                name="payment"
                value={option.value}
                checked={guest.payment === option.value}
                onChange={set("payment")}
                className="mt-1 h-4 w-4 shrink-0 accent-[#5f7d14]"
              />
              <span>
                <span className="block font-medium">{option.title}</span>
                <span className="mt-1 block text-sm text-muted">{option.text}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-10 flex cursor-pointer items-start gap-3 text-sm">
        <input
          type="checkbox"
          required
          checked={acceptedTerms}
          onChange={(e) => onAcceptTerms(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[#5f7d14]"
        />
        <span>
          I agree to the{" "}
          <Link href="/terms" target="_blank" className="underline hover:text-leaf-deep">booking terms & cancellation policy</Link>{" "}
          and{" "}
          <Link href="/privacy" target="_blank" className="underline hover:text-leaf-deep">privacy policy</Link>.
        </span>
      </label>

      <Turnstile onToken={onTurnstileToken} resetKey={turnstileReset} />
      <ErrorMessage message={error} />
      <StepActions onBack={onBack} nextLabel="Confirm booking" busy={busy} nextDisabled={!acceptedTerms} />
    </form>
  );
}
