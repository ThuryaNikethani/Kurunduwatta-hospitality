// Guest bills (POS): types and helpers shared by the server, staff screens and the guest's
// order page. Prices are kept in US cents; they can be shown in LKR at a given rate.
import { makeT, type T } from "./i18n/translate";
import { lineName } from "./i18n/pos-names";

export type PosItem = {
  id: string; // stable: "menu:...", "exp:<slug>", "extra:<id>"
  name: string;
  category: string;
  priceCents: number;
  unit: string | null; // "person", "kayak"... null = each
  image?: string;
  freeOnFullBoard?: boolean; // free for Full Board guests (see forMealPlan)
};

// The price list as one guest sees it: Full Board guests get some activities and extras free
export function forMealPlan(catalog: PosItem[], mealPlan: string): PosItem[] {
  if (mealPlan !== "FB") return catalog;
  return catalog.map((i) => (i.freeOnFullBoard ? { ...i, name: `${i.name} (free with Full Board)`, priceCents: 0 } : i));
}

export type OrderLine = {
  itemId: string | null;
  name: string;
  unitCents: number;
  qty: number;
  unit: string | null;
  request?: boolean; // asked for by the guest, not on the menu: Reception sets the price
  priced?: boolean; // the price of a request has been set
};

// A guest's request (e.g. tissues) still waiting for Reception to set its price
export const needsPrice = (l: OrderLine) => Boolean(l.request && !l.priced);

export type OrderStatus = "new" | "accepted" | "done" | "cancelled";

export type FolioOrder = {
  id: number;
  bookingReference: string;
  source: "guest" | "staff";
  status: OrderStatus;
  lines: OrderLine[];
  totalCents: number;
  note: string;
  createdBy: string;
  createdAt: string;
  acceptedBy: string;
  acceptedAt: string | null;
  doneAt: string | null;
  cancelledAt: string | null;
  cancelReason: string;
  guestNotified: string;
};

// What the guest owes: the room (less what was paid before check-in) plus accepted orders,
// plus the service charge on those orders when it is switched on.
export type Bill = {
  roomCents: number;
  roomPaidCents: number;
  ordersCents: number; // accepted and done orders
  serviceRate: number; // % on orders, 0 = no service charge
  serviceCents: number;
  waitingCents: number; // orders not accepted yet (not on the bill)
  dueCents: number;
};

// Staff choose whether orders carry a service charge, and how much
export type PosSettings = { serviceCharge: boolean; serviceRate: number };
export const defaultPosSettings: PosSettings = { serviceCharge: false, serviceRate: 10 };
export const MAX_SERVICE_RATE = 25;

// Generous limits no real order reaches: they only stop mistakes (1000 bottles) and misuse
export const MAX_QTY = 99;
export const MAX_LINES = 100;
export const MAX_REQUEST_LENGTH = 150; // letters in a guest's request for something not on the menu

// Orders on the bill
export const onBill = (o: Pick<FolioOrder, "status">) => o.status === "accepted" || o.status === "done";

// serviceRate: % added to the orders (0 = none)
export function billFor(booking: { totalCents: number; advanceCents: number; paymentStatus: string }, orders: FolioOrder[], serviceRate = 0): Bill {
  const roomPaidCents = booking.paymentStatus === "paid" ? Math.min(booking.advanceCents, booking.totalCents) : 0;
  const ordersCents = orders.filter(onBill).reduce((n, o) => n + o.totalCents, 0);
  const serviceCents = serviceRate > 0 ? Math.round((ordersCents * serviceRate) / 100) : 0;
  const waitingCents = orders.filter((o) => o.status === "new").reduce((n, o) => n + o.totalCents, 0);
  return {
    roomCents: booking.totalCents,
    roomPaidCents,
    ordersCents,
    serviceRate,
    serviceCents,
    waitingCents,
    dueCents: booking.totalCents - roomPaidCents + ordersCents + serviceCents,
  };
}

// "10" or "12.5"
export const percent = (rate: number) => `${Number(rate.toFixed(2))}%`;

export type Money = { currency: "USD" | "LKR"; rate: number };

// "USD 12.00" or "LKR 3,988"
export function money(cents: number, m: Money = { currency: "USD", rate: 1 }) {
  if (m.currency === "LKR") return `LKR ${Math.round((cents / 100) * m.rate).toLocaleString("en-US")}`;
  return `USD ${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export const lineLabel = (l: OrderLine) => `${l.qty} × ${l.name}${l.unit ? ` (per ${l.unit})` : ""}`;

// The bill's lines (shown on screen, printed and emailed). A negative amount is a payment.
// t: in the guest's language for their printed or emailed bill (English by default)
export function billRows(stayName: string, orders: FolioOrder[], bill: Bill, t: T = makeT(null)) {
  const rows = [{ label: t("{stay} (room)", { stay: stayName }), cents: bill.roomCents }];
  if (bill.roomPaidCents) rows.push({ label: t("Paid before check-in"), cents: -bill.roomPaidCents });
  for (const o of orders.filter(onBill)) {
    for (const l of o.lines) rows.push({ label: `${t("Order #{n}", { n: o.id })}: ${lineName(l, t)}`, cents: l.unitCents * l.qty });
  }
  if (bill.serviceCents) rows.push({ label: t("Service charge {rate} on orders", { rate: percent(bill.serviceRate) }), cents: bill.serviceCents });
  return rows;
}

export const statusLabels: Record<OrderStatus, string> = {
  new: "Waiting for confirmation",
  accepted: "Confirmed",
  done: "Served",
  cancelled: "Cancelled",
};
