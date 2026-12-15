"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminAction } from "@/lib/reservations";
import { useAdminT } from "./AdminLanguage";

type Props = {
  reference: string;
  status: "pending" | "confirmed" | "cancelled";
  paymentStatus: "unpaid" | "paid";
  holdExpired: boolean;
  isBlock?: boolean;
  guestPhone?: string;
  guestEmail?: string;
  walkIn?: boolean; // a walk-in guest pays everything still due, not the advance
  paidInFull?: boolean;
};

const confirmText: Partial<Record<AdminAction, string>> = {
  cancel: "Cancel this booking? The dates will become available again.",
};

const waNumber = (phone: string) => phone.replace(/[^\d]/g, "");

// Confirm / Mark paid / Cancel / Reopen buttons for one booking.
export default function BookingActions({
  reference,
  status,
  paymentStatus,
  holdExpired,
  isBlock = false,
  guestPhone = "",
  guestEmail = "",
  walkIn = false,
  paidInFull = false,
}: Props) {
  const router = useRouter();
  const { t, messageT } = useAdminT();
  const [busy, setBusy] = useState<AdminAction | "link" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [link, setLink] = useState<{ url: string; amountCents: number; copied: boolean } | null>(null);
  const [notifyGuest, setNotifyGuest] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const canEmail = !isBlock && Boolean(guestEmail);

  // A fresh 48-hour card payment link for the guest's 50% advance.
  async function paymentLink() {
    setBusy("link");
    setError(null);
    const res = await fetch("/api/admin/payment-link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference }),
    });
    const data = await res.json();
    if (res.ok) {
      const copied = await navigator.clipboard?.writeText(data.url).then(() => true, () => false);
      setLink({ url: data.url, amountCents: data.amountCents, copied: Boolean(copied) });
    } else setError(data.error ? messageT(data.error) : t("Couldn't create the link."));
    setBusy(null);
  }

  async function run(action: AdminAction) {
    const question = isBlock && action === "cancel" ? t("Remove this block? The dates will become available again.") : confirmText[action] ? t(confirmText[action]!) : undefined;
    if (question && !window.confirm(question)) return;
    setBusy(action);
    setError(null);
    setNotice(null);
    const res = await fetch("/api/admin/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference, action, notifyGuest: canEmail && notifyGuest }),
    });
    const data = await res.json();
    if (res.ok) {
      if (data.emailError) setError(messageT(data.emailError));
      else if (data.emailed) setNotice(action === "confirm" ? t("Confirmation emailed to {email}", { email: data.emailed }) : t("Cancellation emailed to {email}", { email: data.emailed }));
      router.refresh();
    } else setError(data.error ? messageT(data.error) : t("Couldn't update the booking."));
    setBusy(null);
  }

  const button = "border px-3 py-2 text-[11px] uppercase tracking-[0.15em] transition-colors disabled:opacity-40";
  const buttons: { action: AdminAction; label: string; className: string; show: boolean }[] = [
    { action: "confirm", label: "Confirm", className: "border-leaf-deep bg-leaf/20 hover:bg-leaf", show: !isBlock && status === "pending" },
    { action: "mark-paid", label: "Mark advance paid", className: "border-forest/30 hover:border-forest", show: !isBlock && status !== "cancelled" && paymentStatus === "unpaid" },
    { action: "reopen", label: isBlock ? "Block again" : holdExpired ? "Hold again (48h)" : "Reopen", className: "border-forest/30 hover:border-forest", show: status === "cancelled" || holdExpired },
    { action: "cancel", label: isBlock ? "Remove block" : "Cancel", className: "border-amber-deep/40 text-amber-deep hover:bg-amber/10", show: status !== "cancelled" },
  ];
  const canSendLink = !isBlock && status !== "cancelled" && !holdExpired && (walkIn ? !paidInFull : paymentStatus === "unpaid");

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {buttons
          .filter((b) => b.show)
          .map((b) => (
            <button key={b.action} type="button" disabled={busy !== null} onClick={() => run(b.action)} className={`${button} ${b.className}`}>
              {busy === b.action ? "…" : t(b.label)}
            </button>
          ))}
        {canSendLink && (
          <button type="button" disabled={busy !== null} onClick={paymentLink} className={`${button} border-forest/30 hover:border-forest`}>
            {busy === "link" ? "…" : t("Card payment link")}
          </button>
        )}
      </div>
      {link && (
        <div className="mt-3 border border-leaf-deep/30 bg-leaf/10 p-3 text-xs">
          <p>
            {link.copied ? `${t("Link copied.")} ` : ""}
            {t("Valid for 48 hours")} · {walkIn ? t("to pay") : t("advance")} USD {(link.amountCents / 100).toFixed(2)}
          </p>
          <input readOnly value={link.url} onFocus={(e) => e.target.select()} className="mt-2 w-full border border-forest/15 bg-cream px-2 py-1" />
          {guestPhone && (
            <a
              href={`https://wa.me/${waNumber(guestPhone)}?text=${encodeURIComponent(
                walkIn
                  ? `Hello! Please use this secure link to pay for your stay (${reference}): ${link.url}`
                  : `Hello! Please use this secure link to pay the 50% advance for your booking ${reference}: ${link.url}`,
              )}`}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block text-leaf-deep underline"
            >
              {t("Send on WhatsApp")}
            </a>
          )}
        </div>
      )}
      {canEmail && status !== "cancelled" && (
        <label className="mt-3 flex w-fit cursor-pointer items-center gap-2 text-xs text-muted">
          <input type="checkbox" checked={notifyGuest} onChange={(e) => setNotifyGuest(e.target.checked)} className="h-3.5 w-3.5 accent-[#5f7d14]" />
          {t("Email the guest when I confirm or cancel")}
        </label>
      )}
      {notice && <p className="mt-2 text-xs text-leaf-deep">✓ {notice}</p>}
      {error && <p role="alert" className="mt-2 text-xs text-amber-deep">{error}</p>}
    </div>
  );
}
