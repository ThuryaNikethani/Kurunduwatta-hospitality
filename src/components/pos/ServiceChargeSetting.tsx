"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAdminT } from "@/components/admin/AdminLanguage";
import { MAX_SERVICE_RATE, type PosSettings } from "@/lib/pos";

const button = "border px-4 py-2.5 text-xs uppercase tracking-[0.15em] transition-colors disabled:opacity-40";

// Staff: whether guest orders carry a service charge, and how much. Bills already paid
// keep the service charge they were paid with.
export default function ServiceChargeSetting({ initial, changed }: { initial: PosSettings; changed: string | null }) {
  const router = useRouter();
  const { t, messageT } = useAdminT();
  const [on, setOn] = useState(initial.serviceCharge);
  const [rate, setRate] = useState(String(initial.serviceRate));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dirty = on !== initial.serviceCharge || Number(rate) !== initial.serviceRate;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/pos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "settings", serviceCharge: on, serviceRate: Number(rate) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ? messageT(data.error) : t("Couldn't save."));
      setNotice(on ? t("Saved. A {rate}% service charge is added to orders on open bills.", { rate: Number(rate) }) : t("Saved. Orders have no service charge."));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Couldn't save."));
    }
    setBusy(false);
  }

  return (
    <form onSubmit={save} className="mb-8 border border-forest/10 bg-cream p-5 print:hidden">
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex cursor-pointer items-center gap-2 pb-2 text-sm">
          <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} className="h-4 w-4 accent-[#5f7d14]" />
          {t("Add a service charge to guest orders")}
        </label>
        <label className={`text-xs uppercase tracking-[0.15em] text-muted ${on ? "" : "opacity-50"}`}>
          {t("Service charge %")}
          <input
            type="number"
            min={0.01}
            max={MAX_SERVICE_RATE}
            step="0.01"
            required
            disabled={!on}
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            className="mt-1 block w-28 border border-forest/20 bg-white px-3 py-2 text-sm"
          />
        </label>
        <button type="submit" disabled={busy || !dirty} className={`${button} border-forest bg-forest text-cream hover:bg-moss`}>
          {busy ? t("Saving…") : t("Save")}
        </button>
      </div>
      <p className="mt-2 text-xs text-muted">
        {initial.serviceCharge ? t("Now: {rate}% on orders.", { rate: initial.serviceRate }) : t("Now: no service charge on orders.")}{" "}
        {t("It applies to every open bill. Bills already paid keep what was charged.")}
        {changed ? ` ${changed}` : ""}
      </p>
      {notice && <p className="mt-2 text-xs text-leaf-deep">✓ {notice}</p>}
      {error && <p role="alert" className="mt-2 text-xs text-amber-deep">{error}</p>}
    </form>
  );
}
