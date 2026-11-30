// Guest bills (POS): types and helpers shared by the server, staff screens and the guest's
// order page. Prices are kept in US cents; they can be shown in LKR at a given rate.

export type PosItem = {
  id: string; // stable: "menu:...", "exp:<slug>", "extra:<id>"
  name: string;
  category: string;
  priceCents: number;
  unit: string | null; // "person", "kayak"... null = each
  image?: string;
};

export type OrderLine = { itemId: string | null; name: string; unitCents: number; qty: number; unit: string | null };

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

// What the guest owes: the room (less what was paid before check-in) plus accepted orders
export type Bill = {
  roomCents: number;
  roomPaidCents: number;
  ordersCents: number; // accepted and done orders
  waitingCents: number; // orders not accepted yet (not on the bill)
  dueCents: number;
};

export const MAX_QTY = 20;
export const MAX_LINES = 30;

// Orders on the bill
export const onBill = (o: Pick<FolioOrder, "status">) => o.status === "accepted" || o.status === "done";

export function billFor(booking: { totalCents: number; advanceCents: number; paymentStatus: string }, orders: FolioOrder[]): Bill {
  const roomPaidCents = booking.paymentStatus === "paid" ? Math.min(booking.advanceCents, booking.totalCents) : 0;
  const ordersCents = orders.filter(onBill).reduce((n, o) => n + o.totalCents, 0);
  const waitingCents = orders.filter((o) => o.status === "new").reduce((n, o) => n + o.totalCents, 0);
  return { roomCents: booking.totalCents, roomPaidCents, ordersCents, waitingCents, dueCents: booking.totalCents - roomPaidCents + ordersCents };
}

export type Money = { currency: "USD" | "LKR"; rate: number };

// "USD 12.00" or "LKR 3,988"
export function money(cents: number, m: Money = { currency: "USD", rate: 1 }) {
  if (m.currency === "LKR") return `LKR ${Math.round((cents / 100) * m.rate).toLocaleString("en-US")}`;
  return `USD ${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export const lineLabel = (l: OrderLine) => `${l.qty} × ${l.name}${l.unit ? ` (per ${l.unit})` : ""}`;

// The bill's lines (shown on screen, printed and emailed). A negative amount is a payment.
export function billRows(stayName: string, orders: FolioOrder[], bill: Bill) {
  const rows = [{ label: `${stayName} (room)`, cents: bill.roomCents }];
  if (bill.roomPaidCents) rows.push({ label: "Paid before check-in", cents: -bill.roomPaidCents });
  for (const o of orders.filter(onBill)) {
    for (const l of o.lines) rows.push({ label: `Order #${o.id}: ${lineLabel(l)}`, cents: l.unitCents * l.qty });
  }
  return rows;
}

export const statusLabels: Record<OrderStatus, string> = {
  new: "Waiting for confirmation",
  accepted: "Confirmed",
  done: "Served",
  cancelled: "Cancelled",
};
