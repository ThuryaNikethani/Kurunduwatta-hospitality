"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminAction } from "@/lib/reservations";

type Props = {
  reference: string;
  status: "pending" | "confirmed" | "cancelled";
  paymentStatus: "unpaid" | "paid";
  holdExpired: boolean;
};

const confirmText: Partial<Record<AdminAction, string>> = {
  cancel: "Cancel this booking? The dates will become available again.",
};

// Confirm / Mark paid / Cancel / Reopen buttons for one booking.
export default function BookingActions({ reference, status, paymentStatus, holdExpired }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<AdminAction | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(action: AdminAction) {
    if (confirmText[action] && !window.confirm(confirmText[action])) return;
    setBusy(action);
    setError(null);
    const res = await fetch("/api/admin/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference, action }),
    });
    if (res.ok) router.refresh();
    else setError((await res.json()).error ?? "Couldn't update the booking.");
    setBusy(null);
  }

  const button = "border px-3 py-2 text-[11px] uppercase tracking-[0.15em] transition-colors disabled:opacity-40";
  const buttons: { action: AdminAction; label: string; className: string; show: boolean }[] = [
    { action: "confirm", label: "Confirm", className: "border-leaf-deep bg-leaf/20 hover:bg-leaf", show: status === "pending" },
    { action: "mark-paid", label: "Mark advance paid", className: "border-forest/30 hover:border-forest", show: status !== "cancelled" && paymentStatus === "unpaid" },
    { action: "reopen", label: holdExpired ? "Hold again (48h)" : "Reopen", className: "border-forest/30 hover:border-forest", show: status === "cancelled" || holdExpired },
    { action: "cancel", label: "Cancel", className: "border-amber-deep/40 text-amber-deep hover:bg-amber/10", show: status !== "cancelled" },
  ];

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {buttons
          .filter((b) => b.show)
          .map((b) => (
            <button key={b.action} type="button" disabled={busy !== null} onClick={() => run(b.action)} className={`${button} ${b.className}`}>
              {busy === b.action ? "…" : b.label}
            </button>
          ))}
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-amber-deep">{error}</p>}
    </div>
  );
}
