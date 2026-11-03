"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { arrivalTimes } from "@/lib/booking";

// Lets a guest change their arrival time and special requests from /my-booking.
export default function ArrivalDetailsForm({ token, arrivalTime, requests }: { token: string; arrivalTime: string; requests: string }) {
  const router = useRouter();
  const [time, setTime] = useState(arrivalTime);
  const [text, setText] = useState(requests);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    const res = await fetch("/api/my-booking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update", token, arrivalTime: time, requests: text }),
    });
    if (res.ok) {
      setSaved(true);
      router.refresh();
    } else setError((await res.json().catch(() => ({}))).error ?? "Couldn't save. Please try again.");
    setBusy(false);
  }

  const field = "mt-2 w-full border-b border-forest/25 bg-transparent py-2 outline-none focus:border-leaf-deep";
  return (
    <form onSubmit={submit} className="space-y-6">
      <label className="block">
        <span className="eyebrow">Estimated arrival time</span>
        <select value={time} onChange={(e) => setTime(e.target.value)} className={field}>
          <option value="">Not sure yet</option>
          {arrivalTimes.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="eyebrow">Special requests</span>
        <textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={3000}
          placeholder="Dietary needs, celebrations, cot for a baby…"
          className={field}
        />
      </label>
      {error && <p role="alert" className="text-sm text-amber-deep">{error}</p>}
      {saved && <p className="text-sm text-leaf-deep">✓ Saved. Our team has been told.</p>}
      <button type="submit" disabled={busy} className="rounded-full bg-forest px-6 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-moss disabled:opacity-40">
        {busy ? "Saving…" : "Save arrival details"}
      </button>
    </form>
  );
}
