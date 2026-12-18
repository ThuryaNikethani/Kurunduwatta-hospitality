"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { localDate } from "@/lib/i18n/dates";
import { MAX_LINES, MAX_QTY, MAX_REQUEST_LENGTH, money, needsPrice, percent, statusLabels, type Bill, type Money, type OrderLine, type OrderStatus, type PosItem } from "@/lib/pos";
import { formatDate } from "@/components/booking/format";
import GuestActivities, { type GuestActivity } from "./GuestActivities";
import { useSiteT } from "@/components/i18n/SiteLanguage";
import { itemName, lineName } from "@/lib/i18n/pos-names";

type GuestOrderRow = { id: number; status: OrderStatus; lines: OrderLine[]; totalCents: number; note: string; createdAt: string; cancelReason: string };

const time = (iso: string, locale: string) => localDate(new Date(iso), locale, { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit" });
const statusClass: Record<OrderStatus, string> = {
  new: "bg-amber/25 text-amber-deep",
  accepted: "bg-leaf/25 text-leaf-deep",
  done: "bg-forest/10 text-forest",
  cancelled: "bg-forest/5 text-muted line-through",
};

// The guest's phone: the menu, their order basket, their orders (updated every few seconds)
// and their bill so far. Prices in USD, or LKR at today's rate.
export default function GuestOrder({
  token,
  firstName,
  stayName,
  checkIn,
  checkOut,
  today,
  now,
  catalog,
  initialOrders,
  initialBill,
  initialActivities,
  lkrRate,
}: {
  token: string;
  firstName: string;
  stayName: string;
  checkIn: string;
  checkOut: string;
  today: string;
  now: string;
  initialActivities: GuestActivity[];
  catalog: PosItem[];
  initialOrders: GuestOrderRow[];
  initialBill: Bill;
  lkrRate: number | null;
}) {
  const { t, messageT, locale } = useSiteT();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");
  // Things that aren't on the menu (Reception sets the price)
  const [requests, setRequests] = useState<{ key: number; name: string; qty: number }[]>([]);
  const [requestName, setRequestName] = useState("");
  const [requestQty, setRequestQty] = useState(1);
  const [orders, setOrders] = useState(initialOrders);
  const [bill, setBill] = useState(initialBill);
  const [currency, setCurrency] = useState<Money["currency"]>("USD");
  const [open, setOpen] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<number | null>(null);
  const [ended, setEnded] = useState(false);
  const [ordersSent, setOrdersSent] = useState(0);

  const m: Money = currency === "LKR" && lkrRate ? { currency: "LKR", rate: lkrRate } : { currency: "USD", rate: 1 };
  const categories = useMemo(() => [...new Set(catalog.map((i) => i.category))], [catalog]);
  const chosen = catalog.filter((i) => cart[i.id]);
  const count = chosen.reduce((n, i) => n + cart[i.id], 0) + requests.reduce((n, r) => n + r.qty, 0);
  const total = chosen.reduce((n, i) => n + i.priceCents * cart[i.id], 0);

  // Keep the orders and bill up to date while the page is open
  useEffect(() => {
    let stop = false;
    async function refresh() {
      try {
        const res = await fetch(`/api/order/${token}`, { cache: "no-store" });
        if (res.status === 404) setEnded(true);
        if (!res.ok) return;
        const data = await res.json();
        if (!stop) {
          setOrders(data.orders);
          setBill(data.bill);
        }
      } catch {
        // try again next time
      }
    }
    const timer = setInterval(refresh, 8000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [token]);

  const setQty = (id: string, qty: number) =>
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[id];
      else next[id] = Math.min(MAX_QTY, qty);
      return next;
    });

  async function send() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/order/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: [...chosen.map((i) => ({ itemId: i.id, qty: cart[i.id] })), ...requests.map((r) => ({ name: r.name, qty: r.qty }))], note }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ? messageT(data.error) : t("Couldn't send the order."));
      setSent(data.id);
      setOrdersSent((n) => n + 1);
      setCart({});
      setRequests([]);
      setNote("");
      setReviewing(false);
      const fresh = await fetch(`/api/order/${token}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null));
      if (fresh) {
        setOrders(fresh.orders);
        setBill(fresh.bill);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Couldn't send the order."));
    }
    setBusy(false);
  }

  if (ended) {
    return (
      <div className="mx-auto max-w-xl border border-forest/10 bg-cream p-10 text-center">
        <p className="eyebrow">{t("Order to your room")}</p>
        <p className="mt-3 font-display text-4xl">{t("Thank you for staying with us")}</p>
        <p className="mt-4 text-muted">{t("Your bill is closed, so this link no longer works. Please ask Reception if you need anything.")}</p>
      </div>
    );
  }

  const stepper = (item: PosItem) => {
    const qty = cart[item.id] ?? 0;
    const b = "h-9 w-9 border border-forest/25 text-lg disabled:opacity-30";
    return qty === 0 ? (
      <button type="button" onClick={() => setQty(item.id, 1)} className="border border-forest bg-forest px-4 py-2 text-xs uppercase tracking-[0.15em] text-cream">
        {t("Add")}
      </button>
    ) : (
      <span className="flex items-center gap-2" role="group" aria-label={t("How many {item}", { item: itemName(item.name, t) })}>
        <button type="button" className={b} onClick={() => setQty(item.id, qty - 1)} aria-label={t("Fewer")}>−</button>
        <span className="w-6 text-center" aria-live="polite">{qty}</span>
        <button type="button" className={b} disabled={qty >= MAX_QTY} onClick={() => setQty(item.id, qty + 1)} aria-label={t("More")}>+</button>
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-2xl">
      <p className="eyebrow">{messageT(stayName)}</p>
      <h1 className="mt-2 font-display text-4xl md:text-5xl">{firstName ? t("Hello {name}, what can we bring you?", { name: firstName }) : t("Hello, what can we bring you?")}</h1>
      <p className="mt-3 text-sm text-muted">
        {t("Order food, drinks, activities and more. Reception confirms each order, then it goes on your room bill. You pay the bill when you check out on {date}.", { date: formatDate(checkOut, locale) })}
      </p>

      {lkrRate && (
        <div className="mt-5 flex items-center gap-2 text-xs uppercase tracking-[0.15em]" role="group" aria-label={t("Currency")}>
          {(["USD", "LKR"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCurrency(c)}
              aria-pressed={currency === c}
              className={`border px-3 py-1.5 ${currency === c ? "border-forest bg-forest text-cream" : "border-forest/25 text-muted"}`}
            >
              {c}
            </button>
          ))}
          {currency === "LKR" && <span className="normal-case tracking-normal text-muted">{t("USD 1 = LKR {rate} today", { rate: lkrRate.toFixed(2) })}</span>}
        </div>
      )}

      {sent && (
        <p role="status" className="mt-6 border-s-2 border-leaf-deep bg-leaf/15 px-4 py-3 text-sm">
          ✓ {t("Order #{n} sent. Reception will confirm it shortly. You'll see it change below.", { n: sent })}
        </p>
      )}

      <GuestActivities token={token} initial={initialActivities} checkIn={checkIn} checkOut={checkOut} today={today} now={now} refreshKey={ordersSent} />

      {orders.length > 0 && (
        <div className="mt-8 border border-forest/10 bg-cream p-5">
          <h2 className="font-display text-2xl">{t("Your orders")}</h2>
          <ul className="mt-3 divide-y divide-forest/10">
            {[...orders].reverse().map((o) => (
              <li key={o.id} className="py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">
                    #{o.id} · {time(o.createdAt, locale)}
                  </span>
                  <span className={`px-2 py-0.5 text-xs ${statusClass[o.status]}`}>{t(statusLabels[o.status])}</span>
                </div>
                <p className="mt-1 text-muted">{o.lines.map((l) => `${lineName(l, t)}${needsPrice(l) ? ` (${t("price set by Reception")})` : ""}`).join(", ")}</p>
                <p className="mt-1">
                  {money(o.totalCents, m)}
                  {o.lines.some(needsPrice) && <span className="text-xs text-muted"> + {t("items priced by Reception")}</span>}
                </p>
                {o.status === "cancelled" && o.cancelReason && <p className="mt-1 text-xs text-amber-deep">{messageT(o.cancelReason)}</p>}
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1 border-t border-forest/15 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">{t("Room")}</dt>
              <dd>{money(bill.roomCents, m)}</dd>
            </div>
            {bill.roomPaidCents > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">{t("Paid before check-in")}</dt>
                <dd>- {money(bill.roomPaidCents, m)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">{t("Confirmed orders")}</dt>
              <dd>{money(bill.ordersCents, m)}</dd>
            </div>
            {bill.serviceCents > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">{t("Service charge {rate}", { rate: percent(bill.serviceRate) })}</dt>
                <dd>{money(bill.serviceCents, m)}</dd>
              </div>
            )}
            <div className="flex justify-between font-semibold">
              <dt>{t("To pay at check-out")}</dt>
              <dd>{money(bill.dueCents, m)}</dd>
            </div>
            {bill.waitingCents > 0 && <p className="text-xs text-muted">{t("Orders waiting for confirmation ({amount}) are added once Reception confirms them.", { amount: money(bill.waitingCents, m) })}</p>}
          </dl>
        </div>
      )}

      <div className="mt-8 space-y-3">
        {categories.map((category) => {
          const items = catalog.filter((i) => i.category === category);
          const isOpen = open === category;
          const inCart = items.reduce((n, i) => n + (cart[i.id] ?? 0), 0);
          return (
            <section key={category} className="border border-forest/10 bg-cream">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : category)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-start"
              >
                <span className="font-display text-2xl">{t(category)}</span>
                <span className="text-xs text-muted">
                  {inCart ? `${t("{n} chosen", { n: inCart })} · ` : ""}
                  {items.length} {isOpen ? "▲" : "▼"}
                </span>
              </button>
              {isOpen && category === "Cooking service" && (
                <p className="border-t border-forest/10 px-5 pt-4 text-sm text-muted">
                  {t("Brought your own groceries? Hand them to our chef, then order here for how many people will eat. In the note, tell us what to cook and when, e.g. \"rice and curry, dinner at 7 pm\".")}
                </p>
              )}
              {isOpen && (
                <ul className="divide-y divide-forest/10 border-t border-forest/10">
                  {items.map((item) => (
                    <li key={item.id} className="flex items-center gap-4 px-5 py-4">
                      {item.image && (
                        <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded bg-mist">
                          <Image src={item.image} alt="" fill sizes="56px" className="object-cover" />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{itemName(item.name, t)}</span>
                        <span className="text-sm text-amber-deep">
                          {money(item.priceCents, m)}
                          {item.unit ? ` ${t(`per ${item.unit}`)}` : ""}
                        </span>
                      </span>
                      {stepper(item)}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {/* Something that isn't on the menu */}
      <section className="mt-6 border border-forest/10 bg-cream p-5">
        <h2 className="font-display text-2xl">{t("Something not on the menu?")}</h2>
        <p className="mt-1 text-sm text-muted">{t("Ask for anything else - tissues, drinking water, an extra pillow. Reception confirms it and tells you the price, if any.")}</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const name = requestName.trim();
            if (!name) return;
            // The same limit as for any order: up to MAX_LINES different things
            if (chosen.length + requests.length >= MAX_LINES) {
              setError(t("One order can have up to {n} different things. Send this order, then start another.", { n: MAX_LINES }));
              return;
            }
            setRequests((r) => [...r, { key: Date.now(), name, qty: Math.min(MAX_QTY, Math.max(1, Math.floor(requestQty) || 1)) }]);
            setRequestName("");
            setRequestQty(1);
          }}
          className="mt-3 flex flex-wrap items-end gap-3"
        >
          <label className="min-w-[180px] flex-1 text-xs text-muted">
            {t("What do you need?")}
            <input
              value={requestName}
              onChange={(e) => setRequestName(e.target.value)}
              maxLength={MAX_REQUEST_LENGTH}
              placeholder={t("e.g. Tissues, bottle of water")}
              className="mt-1 block w-full border border-forest/20 bg-white px-3 py-2 text-sm"
            />
          </label>
          <label className="text-xs text-muted">
            {t("How many")}
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_QTY}
              value={requestQty}
              onChange={(e) => setRequestQty(Math.min(MAX_QTY, Math.max(0, Math.floor(Number(e.target.value)) || 0)))}
              onBlur={() => setRequestQty((n) => Math.max(1, n))}
              className="mt-1 block w-20 border border-forest/20 bg-white px-2 py-2 text-sm"
            />
          </label>
          <button type="submit" disabled={!requestName.trim()} className="border border-forest bg-forest px-4 py-2.5 text-xs uppercase tracking-[0.15em] text-cream disabled:opacity-40">
            {t("Add")}
          </button>
        </form>
        {error && !reviewing && <p role="alert" className="mt-2 text-xs text-amber-deep">{error}</p>}
        {requests.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm">
            {requests.map((r) => (
              <li key={r.key} className="flex items-center justify-between gap-3">
                <span>
                  {r.qty} × {r.name} <span className="text-xs text-muted">({t("price set by Reception")})</span>
                </span>
                <button type="button" onClick={() => setRequests((list) => list.filter((x) => x.key !== r.key))} aria-label={t("Remove {item}", { item: r.name })} className="text-muted">
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-forest/15 bg-cream/95 px-4 py-4 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur">
          <div className="mx-auto max-w-2xl">
            {reviewing ? (
              <div>
                <p className="font-display text-2xl">{t("Your order")}</p>
                <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-sm">
                  {chosen.map((i) => (
                    <li key={i.id} className="flex justify-between gap-3">
                      <span>
                        {cart[i.id]} × {itemName(i.name, t)}
                        {i.unit ? ` (${t(`per ${i.unit}`)})` : ""}
                      </span>
                      <span className="shrink-0">{money(i.priceCents * cart[i.id], m)}</span>
                    </li>
                  ))}
                  {requests.map((r) => (
                    <li key={r.key} className="flex justify-between gap-3">
                      <span>
                        {r.qty} × {r.name}
                      </span>
                      <span className="shrink-0 text-xs text-muted">{t("price set by Reception")}</span>
                    </li>
                  ))}
                </ul>
                <label className="mt-3 block text-xs text-muted">
                  {t("Note for the kitchen or Reception (optional)")}
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t("e.g. less spicy, bring it at 7 pm, for 3 people")}
                    className="mt-1 w-full border border-forest/20 bg-white px-2 py-1 text-sm"
                  />
                </label>
                {bill.serviceRate > 0 && <p className="mt-2 text-xs text-muted">{t("A {rate} service charge is added to your bill.", { rate: percent(bill.serviceRate) })}</p>}
                {error && <p role="alert" className="mt-2 text-xs text-amber-deep">{error}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button type="button" onClick={send} disabled={busy} className="bg-amber px-6 py-3 text-xs uppercase tracking-[0.2em] text-forest disabled:opacity-40">
                    {busy ? t("Sending…") : `${t("Send order")} · ${money(total, m)}${requests.length ? " +" : ""}`}
                  </button>
                  <button type="button" onClick={() => setReviewing(false)} className="text-xs uppercase tracking-[0.15em] text-muted">
                    {t("Add more")}
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setReviewing(true)} className="flex w-full items-center justify-between bg-forest px-5 py-4 text-cream">
                <span className="text-xs uppercase tracking-[0.2em]">{t("Review order ({n})", { n: count })}</span>
                <span>
                  {money(total, m)}
                  {requests.length ? " +" : ""}
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
