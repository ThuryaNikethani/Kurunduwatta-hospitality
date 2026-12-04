"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MAX_QTY, billFor, billRows, lineLabel, money, needsPrice, statusLabels, type FolioOrder, type Money, type PosItem } from "@/lib/pos";
import RequestPrices, { requestPrices, type PriceInputs } from "./RequestPrices";
import type { Folio } from "@/lib/folio";
import { formatDate } from "@/components/booking/format";
import SheetHeader from "./SheetHeader";
import PrintButtons from "./PrintButtons";
import QrShare from "./QrShare";

type BookingInfo = {
  reference: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkIn: string;
  checkOut: string;
  totalCents: number;
  advanceCents: number;
  paymentStatus: string;
  status: string;
};

type CartLine = { key: string; itemId: string | null; name: string; priceCents: number; qty: number; unit: string | null };

const button = "border px-4 py-2.5 text-xs uppercase tracking-[0.15em] transition-colors disabled:opacity-40";
const field = "mt-1 w-full border border-forest/20 bg-white px-3 py-2 text-sm";
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });
const methods = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "bank-transfer", label: "Bank transfer" },
];

async function post(body: Record<string, unknown>) {
  const res = await fetch("/api/admin/pos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Couldn't save. Please try again.");
  return data;
}

// Staff: one guest's room bill
export default function FolioDesk({
  booking,
  stayName,
  staying,
  folio,
  orders,
  catalog,
  url,
  qrSvg,
  lkrRate,
  serviceRate,
}: {
  booking: BookingInfo;
  stayName: string;
  staying: boolean;
  folio: Folio | null;
  orders: FolioOrder[];
  catalog: PosItem[];
  url: string | null;
  qrSvg: string | null;
  lkrRate: number | null;
  serviceRate: number; // % on orders, 0 = none
}) {
  const router = useRouter();
  const closed = Boolean(folio?.closedAt);
  const [sheet, setSheet] = useState<"bill" | "qr">("bill");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // Cashier
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customName, setCustomName] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [note, setNote] = useState("");
  const [prices, setPrices] = useState<Record<number, PriceInputs>>({}); // order id -> prices typed for requests
  const [emailGuest, setEmailGuest] = useState(true);
  // Bill and check-out
  const [currency, setCurrency] = useState<Money["currency"]>(closed && folio?.paidCurrency === "LKR" ? "LKR" : "USD");
  const [rate, setRate] = useState(String(closed && folio?.paidRate ? folio.paidRate : lkrRate ?? ""));
  const [method, setMethod] = useState("cash");
  const [emailBill, setEmailBill] = useState(true);

  // New guest orders show up here without reloading
  const waiting = orders.filter((o) => o.status === "new").length;
  useEffect(() => {
    if (closed) return;
    const timer = setInterval(() => router.refresh(), 10000);
    return () => clearInterval(timer);
  }, [closed, router]);

  const bill = billFor(booking, orders, serviceRate);
  const rateNumber = Number(rate);
  const lkrOk = Number.isFinite(rateNumber) && rateNumber > 50 && rateNumber < 5000;
  const m: Money = currency === "LKR" && lkrOk ? { currency: "LKR", rate: rateNumber } : { currency: "USD", rate: 1 };
  const rows = billRows(stayName, orders, bill);

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return catalog.filter((i) => i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q)).slice(0, 12);
  }, [search, catalog]);
  const cartTotal = cart.reduce((n, l) => n + l.priceCents * l.qty, 0);

  function addItem(item: PosItem) {
    setCart((c) => {
      const found = c.find((l) => l.itemId === item.id);
      if (found) return c.map((l) => (l === found ? { ...l, qty: Math.min(MAX_QTY, l.qty + 1) } : l));
      return [...c, { key: item.id, itemId: item.id, name: item.name, priceCents: item.priceCents, qty: 1, unit: item.unit }];
    });
  }

  function addCustom() {
    const price = Number(customPrice);
    if (!customName.trim() || !(price > 0)) {
      setError("Enter a name and a price in USD for your own item.");
      return;
    }
    setError(null);
    setCart((c) => [...c, { key: `custom-${Date.now()}`, itemId: null, name: customName.trim(), priceCents: Math.round(price * 100), qty: 1, unit: null }]);
    setCustomName("");
    setCustomPrice("");
  }

  async function run(body: Record<string, unknown>, done: (data: Record<string, unknown>) => string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const data = await post(body);
      setNotice(done(data));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save.");
    }
    setBusy(false);
  }

  const emailed = (data: Record<string, unknown>) =>
    data.emailed ? ` ${booking.guestName} was emailed.` : data.emailError ? ` ${data.emailError}` : "";

  async function addToBill() {
    await run(
      {
        action: "add",
        reference: booking.reference,
        lines: cart.map((l) => (l.itemId ? { itemId: l.itemId, qty: l.qty } : { name: l.name, price: l.priceCents / 100, qty: l.qty })),
        note,
        emailGuest,
      },
      (data) => `✓ Added to the bill.${emailed(data)}`,
    );
    setCart([]);
    setNote("");
  }

  function orderAction(o: FolioOrder, action: "accept" | "done" | "cancel") {
    let reason = "";
    if (action === "cancel") {
      const typed = window.prompt(`Cancel order #${o.id}? The guest is told why (optional):`, "Not available right now");
      if (typed === null) return;
      reason = typed;
    }
    let typed: Record<string, number> | undefined;
    if (action !== "cancel" && o.lines.some(needsPrice)) {
      const r = requestPrices(o.lines, prices[o.id] ?? {});
      if ("error" in r) {
        setError(`Order #${o.id}: ${r.error}`);
        return;
      }
      typed = r.prices;
    }
    run({ action, id: o.id, reason, prices: typed }, (data) => `✓ Order #${o.id} ${action === "accept" ? "accepted" : action === "done" ? "marked served" : "cancelled"}.${emailed(data)}`);
  }

  function checkout() {
    if (currency === "LKR" && !lkrOk) {
      setError("Enter the LKR rate used.");
      return;
    }
    const amount = money(bill.dueCents, m);
    if (!window.confirm(`Check out ${booking.guestName}? Take ${amount} by ${methods.find((x) => x.value === method)?.label.toLowerCase()}. The bill closes and their QR code stops working.`)) return;
    run(
      { action: "checkout", reference: booking.reference, method, currency, rate: currency === "LKR" ? rateNumber : null, emailGuest: emailBill },
      (data) => `✓ Checked out. ${amount} paid.${emailed(data)}`,
    );
  }

  const phone = booking.guestPhone.replace(/[^\d]/g, "");

  const billSheet = (
    <div className={sheet === "bill" ? "print-area" : ""}>
      <div className="border border-forest/10 bg-white p-6 text-[#0b0b0b] print:border-0 print:p-0">
        <SheetHeader title={closed ? "Guest bill (paid)" : "Guest bill"} sub={`${booking.guestName} · ${stayName} · ${booking.reference}`} />
        <p className="mt-2 text-center text-[12px] text-[#444]">
          {formatDate(booking.checkIn)} → {formatDate(booking.checkOut)}
        </p>
        <table className="mt-5 w-full border-collapse text-[13px]">
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-[#e1e0d9] align-top">
                <td className="py-1.5 pr-3">{r.label}</td>
                <td className="whitespace-nowrap py-1.5 text-right tabular-nums">{r.cents < 0 ? `- ${money(-r.cents, m)}` : money(r.cents, m)}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-[#0b0b0b] font-bold">
              <td className="py-2">{closed ? "Paid at check-out" : "To pay at check-out"}</td>
              <td className="whitespace-nowrap py-2 text-right tabular-nums">{money(bill.dueCents, m)}</td>
            </tr>
          </tbody>
        </table>
        {m.currency === "LKR" && <p className="mt-2 text-[11px] text-[#52514e]">Amounts in Sri Lankan rupees at USD 1 = LKR {m.rate.toFixed(2)}. Prices are set in US dollars.</p>}
        {closed && folio && (
          <p className="mt-2 text-[12px]">
            Paid by {methods.find((x) => x.value === folio.paidMethod)?.label.toLowerCase() ?? folio.paidMethod} on {when(folio.closedAt!)} · {folio.closedBy}
          </p>
        )}
        {bill.waitingCents > 0 && !closed && <p className="mt-2 text-[11px] text-amber-deep print:hidden">Not on the bill yet: {money(bill.waitingCents, m)} in orders waiting to be accepted.</p>}
        <div className="mt-10 grid grid-cols-2 gap-8 text-[11px] text-[#52514e]">
          <div>
            <div className="h-8 border-b border-[#52514e]" />
            Guest signature
          </div>
          <div>
            <div className="h-8 border-b border-[#52514e]" />
            Cashier
          </div>
        </div>
        <p className="mt-4 text-center text-[11px] text-[#52514e]">Thank you for staying at Kurunduwatta Villa</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {notice && <p role="status" className="border-l-2 border-leaf-deep bg-leaf/15 px-4 py-3 text-sm print:hidden">{notice}</p>}
      {error && <p role="alert" className="border-l-2 border-amber-deep bg-amber/15 px-4 py-3 text-sm print:hidden">{error}</p>}

      {closed && folio && (
        <p className="border border-forest/10 bg-cream p-5 text-sm print:hidden">
          ✓ Checked out on {when(folio.closedAt!)} by {folio.closedBy}. The bill is closed and the guest&apos;s QR code no longer works.
        </p>
      )}
      {!closed && !staying && (
        <p className="border border-forest/10 bg-cream p-5 text-sm text-muted print:hidden">
          Orders and the QR code are for guests staying now (from their check-in day until check-out, with a confirmed booking).
        </p>
      )}

      {/* QR code for ordering from the room */}
      {!closed && staying && (
        <section className="border border-forest/10 bg-cream p-6 print:hidden">
          <h2 className="font-display text-3xl">Guest&apos;s QR code</h2>
          {!folio || !url || !qrSvg ? (
            <>
              <p className="mt-2 text-sm text-muted">
                Give the guest a QR code at check-in. They scan it with their phone to order food, drinks, activities and more. Orders go on this bill once you accept them.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => run({ action: "open", reference: booking.reference }, () => "✓ QR code ready. Show it to the guest or print it.")}
                className={`${button} mt-4 border-amber bg-amber text-forest hover:bg-amber-light`}
              >
                Make the guest&apos;s QR code
              </button>
            </>
          ) : (
            <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="mx-auto w-48 shrink-0 bg-white p-2 sm:mx-0" role="img" aria-label="QR code for ordering" dangerouslySetInnerHTML={{ __html: qrSvg }} />
              <div className="min-w-0 text-sm">
                <p className="text-muted">The guest scans this with their phone camera to order. It works until they check out.</p>
                <input readOnly value={url} onFocus={(e) => e.target.select()} aria-label="Guest's ordering link" className="mt-3 w-full border border-forest/15 bg-white px-2 py-1 text-xs" />
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
                  <button type="button" onClick={async () => setCopied(await navigator.clipboard?.writeText(url).then(() => true, () => false))} className="text-leaf-deep underline">
                    {copied ? "Copied" : "Copy link"}
                  </button>
                  {phone && (
                    <a
                      href={`https://wa.me/${phone}?text=${encodeURIComponent(`Welcome to Kurunduwatta Villa! Order food, drinks and activities to your room here: ${url}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-leaf-deep underline"
                    >
                      Send link on WhatsApp
                    </a>
                  )}
                  <QrShare qrSvg={qrSvg} url={url} guest={booking.guestName} stay={stayName} />
                  <PrintButtons label="Print QR card" onBeforePrint={() => setSheet("qr")} />
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* The QR card, only when printing it */}
      {sheet === "qr" && url && qrSvg && (
        <div className="print-area hidden bg-white text-center text-[#0b0b0b] print:block">
          <SheetHeader title="Order to your room" sub={`${stayName} · ${booking.guestName}`} />
          <div className="mx-auto mt-4 w-56" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          <p className="mt-3 text-[13px]">Scan with your phone camera to order food, drinks, activities and more.</p>
          <p className="mt-1 text-[12px]">Orders are added to your room bill once we confirm them. You pay at check-out.</p>
        </div>
      )}

      {/* Cashier */}
      {!closed && staying && (
        <section className="border border-forest/10 bg-cream p-6 print:hidden">
          <h2 className="font-display text-3xl">Add to the bill (cashier)</h2>
          <p className="mt-1 text-sm text-muted">For orders the guest gives at Reception, the bar or the restaurant. Added straight to the bill.</p>
          <label className="mt-4 block max-w-xl text-xs uppercase tracking-[0.15em] text-muted">
            Find an item
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. tea, kottu, kayak" className={field} />
          </label>
          {matches.length > 0 && (
            <ul className="mt-2 max-w-xl divide-y divide-forest/10 border border-forest/10 bg-white text-sm">
              {matches.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span>
                    {i.name}
                    <span className="block text-xs text-muted">
                      {i.category} · {money(i.priceCents)}
                      {i.unit ? ` per ${i.unit}` : ""}
                    </span>
                  </span>
                  <button type="button" onClick={() => addItem(i)} className={`${button} shrink-0 border-forest/30 hover:border-forest`}>
                    Add
                  </button>
                </li>
              ))}
            </ul>
          )}
          {search.trim() && matches.length === 0 && <p className="mt-2 text-xs text-muted">Nothing found. Add it as your own item below.</p>}

          <div className="mt-4 flex max-w-xl flex-wrap items-end gap-3">
            <label className="flex-1 text-xs uppercase tracking-[0.15em] text-muted">
              Your own item (e.g. laundry)
              <input value={customName} onChange={(e) => setCustomName(e.target.value)} maxLength={100} className={field} />
            </label>
            <label className="w-32 text-xs uppercase tracking-[0.15em] text-muted">
              Price (USD)
              <input type="number" min={0} step="0.01" value={customPrice} onChange={(e) => setCustomPrice(e.target.value)} className={field} />
            </label>
            <button type="button" onClick={addCustom} className={`${button} border-forest/30 hover:border-forest`}>
              Add
            </button>
          </div>

          {cart.length > 0 && (
            <div className="mt-5 max-w-xl border border-forest/15 bg-white p-4">
              <ul className="space-y-2 text-sm">
                {cart.map((l) => (
                  <li key={l.key} className="flex items-center gap-3">
                    <input
                      type="number"
                      min={1}
                      max={MAX_QTY}
                      value={l.qty}
                      onChange={(e) => setCart((c) => c.map((x) => (x.key === l.key ? { ...x, qty: Math.max(1, Math.min(MAX_QTY, Math.floor(Number(e.target.value)) || 1)) } : x)))}
                      aria-label={`How many ${l.name}`}
                      className="w-16 border border-forest/20 px-2 py-1"
                    />
                    <span className="flex-1">
                      {l.name}
                      {l.unit ? ` (per ${l.unit})` : ""}
                    </span>
                    <span className="tabular-nums">{money(l.priceCents * l.qty)}</span>
                    <button type="button" onClick={() => setCart((c) => c.filter((x) => x.key !== l.key))} aria-label={`Remove ${l.name}`} className="text-muted">
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
              <label className="mt-3 block text-xs text-muted">
                Note (optional)
                <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} className={field} />
              </label>
              {booking.guestEmail && (
                <label className="mt-3 flex items-center gap-2 text-xs text-muted">
                  <input type="checkbox" checked={emailGuest} onChange={(e) => setEmailGuest(e.target.checked)} className="accent-[#5f7d14]" />
                  Email the guest that it&apos;s on their bill
                </label>
              )}
              <button type="button" disabled={busy} onClick={addToBill} className={`${button} mt-4 border-forest bg-forest text-cream hover:bg-moss`}>
                {busy ? "Saving…" : `Add to bill · ${money(cartTotal)}`}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Orders */}
      <section className="border border-forest/10 bg-cream p-6 print:hidden">
        <h2 className="font-display text-3xl">
          Orders {waiting > 0 && <span className="ml-2 bg-amber/25 px-2 py-0.5 align-middle text-sm text-amber-deep">{waiting} waiting</span>}
        </h2>
        {orders.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No orders yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-forest/10">
            {[...orders].reverse().map((o) => (
              <li key={o.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm">
                <span className="min-w-0">
                  <span className="font-medium">
                    #{o.id} · {when(o.createdAt)} · {o.source === "guest" ? "QR code" : `cashier (${o.createdBy})`}
                  </span>
                  <span className="block text-muted">{o.lines.map((l) => `${lineLabel(l)}${l.request ? " (not on the menu)" : ""}`).join(", ")}</span>
                  {!closed && o.status === "new" && <RequestPrices lines={o.lines} values={prices[o.id] ?? {}} onChange={(v) => setPrices((p) => ({ ...p, [o.id]: v }))} />}
                  {o.note && <span className="block text-xs">Note: {o.note}</span>}
                  {o.status === "cancelled" && o.cancelReason && <span className="block text-xs text-muted">Reason: {o.cancelReason}</span>}
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <span className="tabular-nums">{money(o.totalCents)}</span>
                  <span className={`px-2 py-0.5 text-xs ${o.status === "new" ? "bg-amber/25 text-amber-deep" : o.status === "cancelled" ? "bg-forest/5 text-muted" : "bg-leaf/25 text-leaf-deep"}`}>
                    {o.status === "new" ? "Waiting" : statusLabels[o.status]}
                  </span>
                  {!closed && o.status === "new" && (
                    <button type="button" disabled={busy} onClick={() => orderAction(o, "accept")} className={`${button} border-forest bg-forest text-cream`}>
                      Accept
                    </button>
                  )}
                  {!closed && o.status === "accepted" && (
                    <button type="button" disabled={busy} onClick={() => orderAction(o, "done")} className={`${button} border-forest/30`}>
                      Served
                    </button>
                  )}
                  {!closed && (o.status === "new" || o.status === "accepted") && (
                    <button type="button" disabled={busy} onClick={() => orderAction(o, "cancel")} className={`${button} border-forest/20 text-muted`}>
                      Cancel
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* The bill */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end gap-3 print:hidden">
          <h2 className="mr-auto font-display text-3xl">Bill</h2>
          <span className="flex gap-2 text-xs uppercase tracking-[0.15em]" role="group" aria-label="Currency">
            {(["USD", "LKR"] as const).map((c) => (
              <button
                key={c}
                type="button"
                disabled={closed}
                onClick={() => setCurrency(c)}
                aria-pressed={currency === c}
                className={`border px-3 py-2 ${currency === c ? "border-forest bg-forest text-cream" : "border-forest/25 text-muted"}`}
              >
                {c}
              </button>
            ))}
          </span>
          {currency === "LKR" && (
            <label className="text-xs uppercase tracking-[0.15em] text-muted">
              LKR for USD 1
              <input type="number" min={50} max={5000} step="0.01" disabled={closed} value={rate} onChange={(e) => setRate(e.target.value)} className={`${field} w-32`} />
            </label>
          )}
          <PrintButtons label="Print bill" onBeforePrint={() => setSheet("bill")} />
          {closed && booking.guestEmail && (
            <button type="button" disabled={busy} onClick={() => run({ action: "email-bill", reference: booking.reference }, () => `✓ Bill emailed to ${booking.guestEmail}.`)} className={`${button} border-forest/30`}>
              Email bill
            </button>
          )}
        </div>
        {currency === "LKR" && !lkrOk && <p className="text-xs text-amber-deep print:hidden">Today&apos;s rate couldn&apos;t be found. Type the rate to show the bill in LKR.</p>}
        {billSheet}
      </section>

      {/* Check-out */}
      {!closed && booking.status !== "cancelled" && (
        <section className="border border-forest/10 bg-cream p-6 print:hidden">
          <h2 className="font-display text-3xl">Check out</h2>
          <p className="mt-1 text-sm text-muted">
            Take payment for the bill, then close it. To pay: <strong className="text-forest">{money(bill.dueCents, m)}</strong>
            {m.currency === "LKR" ? ` (${money(bill.dueCents)})` : lkrRate ? ` (about ${money(bill.dueCents, { currency: "LKR", rate: lkrRate })})` : ""}.
          </p>
          {waiting > 0 && <p className="mt-2 text-sm text-amber-deep">Accept or cancel the {waiting} waiting order{waiting === 1 ? "" : "s"} first.</p>}
          <div className="mt-4 flex flex-wrap items-end gap-4">
            <label className="text-xs uppercase tracking-[0.15em] text-muted">
              Paid by
              <select value={method} onChange={(e) => setMethod(e.target.value)} className={field}>
                {methods.map((x) => (
                  <option key={x.value} value={x.value}>{x.label}</option>
                ))}
              </select>
            </label>
            {booking.guestEmail && (
              <label className="flex items-center gap-2 pb-2 text-xs text-muted">
                <input type="checkbox" checked={emailBill} onChange={(e) => setEmailBill(e.target.checked)} className="accent-[#5f7d14]" />
                Email the bill to {booking.guestEmail}
              </label>
            )}
            <button type="button" disabled={busy || waiting > 0} onClick={checkout} className={`${button} border-amber bg-amber text-forest hover:bg-amber-light`}>
              Paid · check out
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
