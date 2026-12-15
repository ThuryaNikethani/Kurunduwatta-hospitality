"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAdminT } from "./AdminLanguage";

// withEmail: staff accounts exist, so everyone signs in with their own email.
export default function AdminLoginForm({ withEmail }: { withEmail: boolean }) {
  const router = useRouter();
  const { t, messageT } = useAdminT();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [needCode, setNeedCode] = useState(false); // account has two-step verification
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(withEmail ? { email, password, code } : { password }),
    });
    if (res.ok) {
      router.replace("/admin/dashboard");
      router.refresh();
    } else {
      const data = await res.json();
      if (data.needCode) setNeedCode(true);
      setError(data.error ? messageT(data.error) : t("Couldn't sign in."));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      {withEmail && (
        <label className="block">
          <span className="eyebrow">{t("Email")}</span>
          <input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 w-full border-b border-forest/25 bg-transparent py-2 outline-none focus:border-leaf-deep"
            autoFocus
          />
        </label>
      )}
      <label className="block">
        <span className="eyebrow">{withEmail ? t("Password") : t("Staff password")}</span>
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-2 w-full border-b border-forest/25 bg-transparent py-2 outline-none focus:border-leaf-deep"
          autoFocus={!withEmail}
        />
      </label>
      {needCode && (
        <label className="block">
          <span className="eyebrow">{t("6-digit code from your authenticator app")}</span>
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className="mt-2 w-full border-b border-forest/25 bg-transparent py-2 tracking-[0.4em] outline-none focus:border-leaf-deep"
            autoFocus
          />
        </label>
      )}
      {error && <p role="alert" className="border-l-2 border-amber-deep bg-amber/10 px-4 py-3 text-sm">{error}</p>}
      <button
        type="submit"
        disabled={busy || !password || (withEmail && !email) || (needCode && code.length !== 6)}
        className="w-full bg-forest px-8 py-3 text-sm uppercase tracking-[0.2em] text-cream hover:bg-moss disabled:opacity-40"
      >
        {busy ? t("Signing in…") : t("Sign in")}
      </button>
      {withEmail && (
        <Link href="/admin/forgot-password" className="block text-center text-xs text-muted hover:text-forest">
          {t("Forgot password?")}
        </Link>
      )}
    </form>
  );
}
