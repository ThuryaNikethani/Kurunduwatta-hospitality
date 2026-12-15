"use client";

import { useState } from "react";
import Link from "next/link";
import Turnstile from "@/components/forms/Turnstile";
import { useAdminT } from "./AdminLanguage";

// Asks for a password reset email. The answer is the same whether or not the email has an account.
export default function ForgotPasswordForm() {
  const { t, messageT } = useAdminT();
  const [email, setEmail] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/password-reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "request", email, turnstileToken }),
    });
    if (res.ok) setSent(true);
    else {
      setTurnstileToken(""); // a spam check token works once
      setTurnstileReset((n) => n + 1);
      const message = (await res.json().catch(() => ({}))).error;
      setError(message ? messageT(message) : t("Couldn't send. Please try again."));
    }
    setBusy(false);
  }

  if (sent) {
    return (
      <div className="space-y-6 text-sm">
        <p>{t("If {email} belongs to a staff account, we've sent it a link to choose a new password. It works once and expires in 1 hour.", { email })}</p>
        <p className="text-muted">{t("Not there after a few minutes? Check your spam folder, or ask an owner to reset your password from the Staff page.")}</p>
        <Link href="/admin/login" className="inline-block text-leaf-deep underline">{t("Back to sign in")}</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <label className="block">
        <span className="eyebrow">{t("Your staff email")}</span>
        <input
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-2 w-full border-b border-forest/25 bg-transparent py-2 outline-none focus:border-leaf-deep"
          autoFocus
        />
      </label>
      <Turnstile onToken={setTurnstileToken} resetKey={turnstileReset} />
      {error && <p role="alert" className="border-l-2 border-amber-deep bg-amber/10 px-4 py-3 text-sm">{error}</p>}
      <button
        type="submit"
        disabled={busy || !email}
        className="w-full bg-forest px-8 py-3 text-sm uppercase tracking-[0.2em] text-cream hover:bg-moss disabled:opacity-40"
      >
        {busy ? t("Sending…") : t("Email me a reset link")}
      </button>
      <Link href="/admin/login" className="block text-center text-xs text-muted hover:text-forest">{t("Back to sign in")}</Link>
    </form>
  );
}
