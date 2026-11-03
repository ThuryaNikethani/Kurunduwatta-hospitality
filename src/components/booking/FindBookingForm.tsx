"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Turnstile from "@/components/forms/Turnstile";

// Booking reference + email -> opens the guest's booking on /my-booking.
export default function FindBookingForm() {
  const router = useRouter();
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/my-booking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "find", reference, email, turnstileToken }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.token) {
      router.push(`/my-booking?t=${encodeURIComponent(data.token)}`);
      return;
    }
    setTurnstileToken(""); // a spam check token works once
    setTurnstileReset((n) => n + 1);
    setError(data.error ?? "Couldn't find your booking. Please try again.");
    setBusy(false);
  }

  const field = "mt-2 w-full border-b border-forest/25 bg-transparent py-2 outline-none focus:border-leaf-deep";
  return (
    <form onSubmit={submit} className="space-y-6">
      <label className="block">
        <span className="eyebrow">Booking reference</span>
        <input
          value={reference}
          onChange={(e) => setReference(e.target.value.toUpperCase())}
          placeholder="KV-XXXXXX"
          autoComplete="off"
          maxLength={20}
          className={`${field} uppercase tracking-wider`}
          required
        />
      </label>
      <label className="block">
        <span className="eyebrow">Email used for the booking</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={field} required />
      </label>
      <Turnstile onToken={setTurnstileToken} resetKey={turnstileReset} />
      {error && <p role="alert" className="border-l-2 border-amber-deep bg-amber/10 px-4 py-3 text-sm">{error}</p>}
      <button
        type="submit"
        disabled={busy || !reference || !email}
        className="w-full rounded-full bg-amber px-8 py-3 font-medium text-forest transition-colors hover:bg-amber-light disabled:opacity-40"
      >
        {busy ? "Finding your booking…" : "Find my booking"}
      </button>
    </form>
  );
}
