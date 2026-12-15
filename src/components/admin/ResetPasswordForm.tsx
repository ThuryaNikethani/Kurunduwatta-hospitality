"use client";

import { useState } from "react";
import Link from "next/link";
import { useAdminT } from "./AdminLanguage";

// Sets a new password from the link in the reset email.
export default function ResetPasswordForm({ token, minPassword }: { token: string; minPassword: number }) {
  const { t, messageT } = useAdminT();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== repeat) return setError(t("The two passwords don't match."));
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/password-reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset", token, password }),
    });
    if (res.ok) setDone(true);
    else {
      const message = (await res.json().catch(() => ({}))).error;
      setError(message ? messageT(message) : t("Couldn't save. Please try again."));
    }
    setBusy(false);
  }

  if (done) {
    return (
      <div className="space-y-6 text-sm">
        <p>{t("Your password has been changed, and you've been signed out on other devices.")}</p>
        <Link href="/admin/login" className="inline-block bg-forest px-8 py-3 text-sm uppercase tracking-[0.2em] text-cream hover:bg-moss">
          {t("Sign in")}
        </Link>
      </div>
    );
  }

  const field = "mt-2 w-full border-b border-forest/25 bg-transparent py-2 outline-none focus:border-leaf-deep";
  return (
    <form onSubmit={submit} className="space-y-6">
      <label className="block">
        <span className="eyebrow">{t("New password (at least {count} characters)", { count: minPassword })}</span>
        <input type="password" autoComplete="new-password" minLength={minPassword} value={password} onChange={(e) => setPassword(e.target.value)} className={field} autoFocus />
      </label>
      <label className="block">
        <span className="eyebrow">{t("New password again")}</span>
        <input type="password" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} className={field} />
      </label>
      {error && <p role="alert" className="border-l-2 border-amber-deep bg-amber/10 px-4 py-3 text-sm">{error}</p>}
      <button
        type="submit"
        disabled={busy || password.length < minPassword || !repeat}
        className="w-full bg-forest px-8 py-3 text-sm uppercase tracking-[0.2em] text-cream hover:bg-moss disabled:opacity-40"
      >
        {busy ? t("Saving…") : t("Save new password")}
      </button>
    </form>
  );
}
