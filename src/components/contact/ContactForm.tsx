"use client";

import { useState } from "react";
import { validateEnquiry, type Enquiry } from "@/lib/contact";
import { trackEvent } from "@/lib/analytics";
import { ErrorMessage } from "@/components/booking/fields";
import Turnstile from "@/components/forms/Turnstile";
import { useSiteT } from "@/components/i18n/SiteLanguage";
import Rich from "@/components/i18n/Rich";

const fieldClass = "mt-2 w-full border-b border-forest/20 bg-transparent py-2 outline-none focus:border-leaf-deep";

const empty: Enquiry = { name: "", email: "", phone: "", arrival: "", guests: "2", message: "", website: "" };

// Contact page enquiry form - emailed to the villa through /api/contact.
export default function ContactForm() {
  const { t, messageT } = useSiteT();
  const [form, setForm] = useState<Enquiry>(empty);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const set = (key: keyof Enquiry) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setError(null);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const invalid = validateEnquiry(form);
    if (invalid) return setError(messageT(invalid));

    setBusy(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, turnstileToken }),
      });
      const data = await res.json();
      setTurnstileToken(""); // a spam check token works once
      setTurnstileReset((n) => n + 1);
      if (!res.ok) throw new Error(data.error);
      trackEvent("enquiry_sent");
      setSentTo(form.email);
      setForm(empty);
    } catch (err) {
      setError(err instanceof Error && err.message ? messageT(err.message) : t("Couldn't send. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <div className="border border-forest/15 bg-mist/50 p-8">
        <p className="eyebrow">{t("Enquiry sent")}</p>
        <p className="mt-3 font-display text-3xl">{t("Thank you!")}</p>
        <p className="mt-3 text-muted">
          <Rich text={t("Your message has been sent to our team. We've emailed a copy to {email}.")} values={{ email: <strong className="text-forest">{sentTo}</strong> }} />
        </p>
        <button type="button" onClick={() => setSentTo(null)} className="mt-6 text-sm font-medium text-leaf-deep underline underline-offset-4 hover:text-amber-deep">
          {t("Send another message")}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <label className="block">
        <span className="eyebrow">{t("Name")}</span>
        <input name="name" autoComplete="name" value={form.name} onChange={set("name")} className={fieldClass} />
      </label>
      <label className="block">
        <span className="eyebrow">{t("Email")}</span>
        <input name="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} className={fieldClass} />
      </label>
      <label className="block">
        <span className="eyebrow">{t("Phone / WhatsApp (optional)")}</span>
        <input name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} className={fieldClass} />
      </label>
      <div className="grid grid-cols-2 gap-6">
        <label className="block">
          <span className="eyebrow">{t("Arrival")}</span>
          <input name="arrival" type="date" value={form.arrival} onChange={set("arrival")} className={fieldClass} />
        </label>
        <label className="block">
          <span className="eyebrow">{t("Guests")}</span>
          <input name="guests" type="number" min={1} value={form.guests} onChange={set("guests")} className={fieldClass} />
        </label>
      </div>
      <label className="block">
        <span className="eyebrow">{t("Message")}</span>
        <textarea name="message" rows={4} maxLength={3000} value={form.message} onChange={set("message")} className={fieldClass} />
      </label>

      {/* Honeypot - hidden from people, catches spam bots */}
      <div aria-hidden className="absolute -left-[9999px]">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
        </label>
      </div>

      <Turnstile onToken={setTurnstileToken} resetKey={turnstileReset} />
      <ErrorMessage message={error} />

      <button
        type="submit"
        disabled={busy}
        className="rounded-full bg-forest px-8 py-3 text-[0.95rem] font-medium text-cream transition-colors hover:bg-moss disabled:opacity-40"
      >
        {t(busy ? "Sending…" : "Send enquiry")}
      </button>
    </form>
  );
}
