"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// withEmail: staff accounts exist, so everyone signs in with their own email.
export default function AdminLoginForm({ withEmail }: { withEmail: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(withEmail ? { email, password } : { password }),
    });
    if (res.ok) {
      router.replace("/admin");
      router.refresh();
    } else {
      setError((await res.json()).error ?? "Couldn't sign in.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      {withEmail && (
        <label className="block">
          <span className="eyebrow">Email</span>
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
        <span className="eyebrow">{withEmail ? "Password" : "Staff password"}</span>
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-2 w-full border-b border-forest/25 bg-transparent py-2 outline-none focus:border-leaf-deep"
          autoFocus={!withEmail}
        />
      </label>
      {error && <p role="alert" className="border-l-2 border-amber-deep bg-amber/10 px-4 py-3 text-sm">{error}</p>}
      <button
        type="submit"
        disabled={busy || !password || (withEmail && !email)}
        className="w-full bg-forest px-8 py-3 text-sm uppercase tracking-[0.2em] text-cream hover:bg-moss disabled:opacity-40"
      >
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
