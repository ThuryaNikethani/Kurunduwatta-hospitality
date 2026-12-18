"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { lineLabel, money, needsPrice, type FolioOrder, type OrderStatus } from "@/lib/pos";
import RequestPrices, { requestPrices, type PriceInputs } from "./RequestPrices";
import SheetHeader from "./SheetHeader";
import { printSheet } from "./PrintButtons";
import { useAdminT } from "@/components/admin/AdminLanguage";

export type BoardRow = FolioOrder & { guestName: string; staySlug: string; guestEmail: string; guestPhone: string };

const time = (iso: string, locale: string) => new Date(iso).toLocaleTimeString(locale, { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit" });
const button = "border px-3 py-2 text-[11px] uppercase tracking-[0.15em] transition-colors disabled:opacity-40";

// A short "ding" made in the browser (no sound file needed)
function ding(ctx: AudioContext) {
  for (const [i, freq] of [880, 1320].entries()) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
    gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + i * 0.18 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.35);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + i * 0.18);
    osc.stop(ctx.currentTime + i * 0.18 + 0.4);
  }
}

type Result = { id: number; text: string; whatsapp?: string; error?: boolean };

// Staff: guest orders as they come in. New orders ring and show at the top; accepting one adds
// it to the guest's bill and emails them. Checks for new orders every 5 seconds.
export default function OrdersBoard({ initial, stayNames }: { initial: BoardRow[]; stayNames: Record<string, string> }) {
  const { t, messageT, locale, nameT } = useAdminT();
  const [orders, setOrders] = useState(initial);
  const [sound, setSound] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<BoardRow | null>(null);
  const [prices, setPrices] = useState<Record<number, PriceInputs>>({}); // order id -> prices typed for requests
  const seen = useRef(new Set(initial.filter((o) => o.status === "new").map((o) => o.id)));
  const audio = useRef<AudioContext | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/pos", { cache: "no-store" });
      if (!res.ok) return;
      const data: { orders: BoardRow[] } = await res.json();
      const fresh = data.orders.filter((o) => o.status === "new" && !seen.current.has(o.id));
      fresh.forEach((o) => seen.current.add(o.id));
      if (fresh.length) {
        if (audio.current) ding(audio.current);
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          new Notification(t("New order from {room}", { room: stayNames[fresh[0].staySlug] ?? fresh[0].staySlug }), { body: fresh[0].lines.map(lineLabel).join(", ") });
        }
      }
      setOrders(data.orders);
    } catch {
      // try again next time
    }
  }, [stayNames, t]);

  useEffect(() => {
    const timer = setInterval(refresh, 5000);
    return () => clearInterval(timer);
  }, [refresh]);

  // The page title shows how many orders are waiting, so it stands out in a background tab
  const waiting = orders.filter((o) => o.status === "new").length;
  useEffect(() => {
    document.title = waiting ? `(${waiting}) ${t("New orders")} | Kurunduwatta Villa` : `${t("Guest orders")} | Kurunduwatta Villa`;
  }, [waiting, t]);

  function turnOnAlerts() {
    audio.current ??= new AudioContext();
    void audio.current.resume();
    ding(audio.current);
    setSound(true);
    if (typeof Notification !== "undefined" && Notification.permission === "default") void Notification.requestPermission();
  }

  async function act(o: BoardRow, action: "accept" | "done" | "cancel") {
    let reason = "";
    if (action === "cancel") {
      // The reason is sent to the guest, so the suggested reason stays in English
      const typed = window.prompt(t("Cancel order #{id}? The guest is told why (optional, in English):", { id: o.id }), "Not available right now");
      if (typed === null) return;
      reason = typed;
    }
    let typed: Record<string, number> | undefined;
    if (action !== "cancel" && o.lines.some(needsPrice)) {
      const r = requestPrices(o.lines, prices[o.id] ?? {});
      if ("error" in r) {
        setError(`${t("Order #{id}", { id: o.id })}: ${messageT(r.error)}`);
        return;
      }
      typed = r.prices;
    }
    setBusy(o.id);
    setError(null);
    try {
      const res = await fetch("/api/admin/pos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, id: o.id, reason, prices: typed }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ? messageT(data.error) : t("Couldn't save."));
      if (action !== "done") {
        const phone = o.guestPhone.replace(/[^\d]/g, "");
        const message =
          action === "accept"
            ? `Hello ${o.guestName.split(" ")[0]}, your order #${o.id} (${o.lines.map(lineLabel).join(", ")}) is confirmed and added to your room bill. - Kurunduwatta Villa`
            : `Hello ${o.guestName.split(" ")[0]}, sorry, we couldn't take your order #${o.id}${reason ? `: ${reason}` : ""}. It is not on your bill. - Kurunduwatta Villa`;
        setResult({
          id: o.id,
          text: data.emailed
            ? `✓ ${t(action === "accept" ? "Order #{id} accepted." : "Order #{id} cancelled.", { id: o.id })} ${t("{name} was emailed.", { name: o.guestName })}`
            : data.emailError
              ? messageT(data.emailError)
              : `${t(action === "accept" ? "Order #{id} accepted." : "Order #{id} cancelled.", { id: o.id })} ${t("The guest has no email address - tell them another way.")}`,
          whatsapp: phone ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}` : undefined,
          error: Boolean(data.emailError),
        });
      }
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Couldn't save."));
    }
    setBusy(null);
  }

  function printTicket(o: BoardRow, size: "a4" | "receipt") {
    setTicket(o);
    setTimeout(() => printSheet(size), 50);
  }

  const groups: { title: string; status: OrderStatus[]; empty: string }[] = [
    { title: t("New - waiting for you"), status: ["new"], empty: t("No new orders.") },
    { title: t("Accepted - to serve"), status: ["accepted"], empty: t("Nothing to serve.") },
    { title: t("Served / cancelled today"), status: ["done", "cancelled"], empty: t("Nothing yet today.") },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-3 print:hidden">
        {!sound ? (
          <button type="button" onClick={turnOnAlerts} className={`${button} border-amber bg-amber text-forest`}>
            🔔 {t("Turn on sound for new orders")}
          </button>
        ) : (
          <span className="text-xs text-leaf-deep">🔔 {t("Sound is on. Keep this page open to hear new orders.")}</span>
        )}
        <span className="text-xs text-muted">{t("Checks for new orders every 5 seconds.")}</span>
      </div>

      {result && (
        <div role="status" className={`mb-6 flex flex-wrap items-center gap-4 border-l-2 px-4 py-3 text-sm print:hidden ${result.error ? "border-amber-deep bg-amber/15" : "border-leaf-deep bg-leaf/15"}`}>
          <span>{result.text}</span>
          {result.whatsapp && (
            <a href={result.whatsapp} target="_blank" rel="noreferrer" className="text-leaf-deep underline">
              {t("Send a WhatsApp message too")}
            </a>
          )}
          <button type="button" onClick={() => setResult(null)} className="ml-auto text-xs text-muted" aria-label={t("Close")}>
            ✕
          </button>
        </div>
      )}
      {error && <p role="alert" className="mb-6 text-sm text-amber-deep print:hidden">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-3 print:hidden">
        {groups.map((g) => {
          const list = orders.filter((o) => g.status.includes(o.status));
          return (
            <section key={g.title} className="border border-forest/10 bg-cream p-4">
              <h2 className="font-display text-2xl">
                {g.title} <span className="text-base text-muted">({list.length})</span>
              </h2>
              {list.length === 0 && <p className="mt-3 text-sm text-muted">{g.empty}</p>}
              <ul className="mt-3 space-y-3">
                {list.map((o) => (
                  <li key={o.id} className={`border bg-white p-4 text-sm ${o.status === "new" ? "border-amber" : "border-forest/10"}`}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold">
                        #{o.id} · {stayNames[o.staySlug] ?? o.staySlug}
                      </span>
                      <span className="text-xs text-muted">
                        {time(o.createdAt, locale)} · {o.source === "guest" ? t("QR code") : t("cashier ({name})", { name: o.createdBy })}
                      </span>
                    </div>
                    <Link href={`/admin/pos/${o.bookingReference}`} className="text-xs text-leaf-deep">
                      {o.guestName} · {o.bookingReference}
                    </Link>
                    <ul className="mt-2 space-y-0.5">
                      {o.lines.map((l, i) => (
                        <li key={i}>
                          {lineLabel(l)}
                          {l.request && <span className="text-xs text-amber-deep"> {t("(not on the menu)")}</span>}
                        </li>
                      ))}
                    </ul>
                    {o.status === "new" && <RequestPrices lines={o.lines} values={prices[o.id] ?? {}} onChange={(v) => setPrices((p) => ({ ...p, [o.id]: v }))} />}
                    {o.note && <p className="mt-2 bg-amber/15 px-2 py-1 text-xs">{t("Note:")} {o.note}</p>}
                    <p className="mt-2 font-medium">{money(o.totalCents)}</p>
                    {o.status === "cancelled" && <p className="mt-1 text-xs text-muted">{t("Cancelled")}{o.cancelReason ? `: ${o.cancelReason}` : ""}</p>}
                    {o.status === "done" && <p className="mt-1 text-xs text-muted">{t("Served · on the bill")}</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {o.status === "new" && (
                        <button type="button" disabled={busy === o.id} onClick={() => act(o, "accept")} className={`${button} border-forest bg-forest text-cream hover:bg-moss`}>
                          {t("Accept")}
                        </button>
                      )}
                      {o.status === "accepted" && (
                        <button type="button" disabled={busy === o.id} onClick={() => act(o, "done")} className={`${button} border-forest bg-forest text-cream hover:bg-moss`}>
                          {t("Served")}
                        </button>
                      )}
                      {(o.status === "new" || o.status === "accepted") && (
                        <>
                          <button type="button" disabled={busy === o.id} onClick={() => act(o, "cancel")} className={`${button} border-forest/20 text-muted hover:border-forest/50`}>
                            {t("Cancel")}
                          </button>
                          <button type="button" onClick={() => printTicket(o, "receipt")} className={`${button} border-forest/20 text-muted hover:border-forest/50`}>
                            {t("Ticket 80 mm")}
                          </button>
                          <button type="button" onClick={() => printTicket(o, "a4")} className={`${button} border-forest/20 text-muted hover:border-forest/50`}>
                            {t("Ticket A4")}
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {/* The kitchen ticket, only when printing */}
      {ticket && (
        <div className="print-area hidden bg-white text-[#0b0b0b] print:block">
          <SheetHeader title={t("Kitchen ticket · order #{id}", { id: ticket.id })} sub={`${stayNames[ticket.staySlug] ?? ticket.staySlug} · ${ticket.guestName}`} />
          <p className="mt-2 text-center text-[12px]">
            {new Date(ticket.createdAt).toLocaleString(locale, { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" })}
          </p>
          <table className="mt-4 w-full border-collapse text-[14px]">
            <tbody>
              {ticket.lines.map((l, i) => (
                <tr key={i} className="border-b border-[#ccc] align-top">
                  <td className="w-10 py-2 pr-2 text-[18px] font-bold">{l.qty} ×</td>
                  <td className="py-2">{nameT(l.name)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {ticket.note && <p className="mt-3 border border-[#999] p-2 text-[13px] font-semibold">{t("Note:")} {ticket.note}</p>}
          <p className="mt-4 text-[11px]">{t("Accepted by {name}", { name: ticket.acceptedBy || "-" })}</p>
        </div>
      )}
    </div>
  );
}
