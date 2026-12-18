// Guest bills (server only). Guests pay for the room before they move in; everything else
// during the stay - food, drinks, activities, services - goes on their room bill and is paid
// at check-out. Guests order with their own QR code (staff accept the order before it is
// charged), or at the cashier (staff add it straight to the bill).
import { withOption } from "./experience-options";
import { randomBytes } from "node:crypto";
import { getDb } from "./db";
import { sriLankaToday } from "./booking";
import { getBooking, type BookingRow } from "./reservations";
import { getStay, getStays } from "./cms";
import { posCatalog } from "./pos-catalog";
import { groups, reserveActivities, timedExperiences } from "./activity-times";
import { capacityOf } from "./activity-hours";
import { MAX_LINES, MAX_QTY, MAX_REQUEST_LENGTH, MAX_SERVICE_RATE, billFor, forMealPlan, needsPrice, defaultPosSettings, type Bill, type FolioOrder, type OrderLine, type PosItem, type PosSettings } from "./pos";

export class FolioError extends Error {}

export type Folio = {
  bookingReference: string;
  token: string;
  createdBy: string;
  createdAt: string;
  closedAt: string | null;
  closedBy: string;
  paidCents: number;
  paidMethod: string;
  paidCurrency: string;
  paidRate: number | null;
  serviceRate: number | null; // % used at check-out (null = none)
};

const FOLIO = `booking_reference AS "bookingReference", token, created_by AS "createdBy", created_at::text AS "createdAt",
  closed_at::text AS "closedAt", closed_by AS "closedBy", paid_cents AS "paidCents", paid_method AS "paidMethod",
  paid_currency AS "paidCurrency", paid_rate::float8 AS "paidRate",
  service_rate::float8 AS "serviceRate"`;

// p: table prefix, e.g. "o." when joined with bookings
const orderColumns = (p = "") => `${p}id AS id, ${p}booking_reference AS "bookingReference", ${p}source AS source, ${p}status AS status,
  ${p}lines AS lines, ${p}total_cents AS "totalCents", ${p}note AS note, ${p}created_by AS "createdBy", ${p}created_at::text AS "createdAt",
  ${p}accepted_by AS "acceptedBy", ${p}accepted_at::text AS "acceptedAt", ${p}done_at::text AS "doneAt", ${p}cancelled_at::text AS "cancelledAt",
  ${p}cancel_reason AS "cancelReason", ${p}guest_notified AS "guestNotified"`;
const ORDER = orderColumns();

// ---------- Service charge on orders (a setting staff can change) ----------

const SETTINGS_KEY = "pos-settings";

export async function getPosSettings(): Promise<PosSettings> {
  const db = await getDb();
  const [row] = await db.query<{ value: Partial<PosSettings> }>("SELECT value FROM site_content WHERE key = $1", [SETTINGS_KEY]);
  const v = row?.value ?? {};
  const rate = Number(v.serviceRate);
  return {
    serviceCharge: v.serviceCharge === true,
    serviceRate: Number.isFinite(rate) && rate > 0 && rate <= MAX_SERVICE_RATE ? rate : defaultPosSettings.serviceRate,
  };
}

export async function savePosSettings(input: { serviceCharge?: unknown; serviceRate?: unknown }, staffName: string): Promise<PosSettings> {
  const rate = Math.round(Number(input.serviceRate) * 100) / 100;
  if (!Number.isFinite(rate) || rate <= 0 || rate > MAX_SERVICE_RATE) throw new FolioError(`Please enter a service charge from 0.01% to ${MAX_SERVICE_RATE}%.`);
  const value: PosSettings = { serviceCharge: input.serviceCharge === true, serviceRate: rate };
  const db = await getDb();
  await db.query(
    `INSERT INTO site_content (key, value, updated_by, updated_at) VALUES ($1, $2::text::jsonb, $3, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now()`,
    [SETTINGS_KEY, JSON.stringify(value), staffName],
  );
  return value;
}

// Who last changed the service charge setting
export async function posSettingsChange() {
  const db = await getDb();
  const [row] = await db.query<{ updatedBy: string; updatedAt: string }>(
    `SELECT updated_by AS "updatedBy", updated_at::text AS "updatedAt" FROM site_content WHERE key = $1`,
    [SETTINGS_KEY],
  );
  return row ?? null;
}

// The service charge % for a bill: what was used at check-out for a closed bill,
// otherwise today's setting (0 when switched off).
export function serviceRateFor(folio: Pick<Folio, "closedAt" | "serviceRate"> | null, settings: PosSettings) {
  if (folio?.closedAt) return folio.serviceRate ?? 0;
  return settings.serviceCharge ? settings.serviceRate : 0;
}

// A guest's bill with the right service charge
export async function billForBooking(booking: BookingRow, orders: FolioOrder[], folio?: Folio | null): Promise<Bill> {
  const f = folio === undefined ? await getFolio(booking.reference) : folio;
  return billFor(booking, orders, serviceRateFor(f, await getPosSettings()));
}

const validToken = (token: string) => /^[A-Za-z0-9_-]{32}$/.test(token);

// A booking whose guest is staying now (or arrives / leaves today) and can run a bill
function staying(b: BookingRow | null, today = sriLankaToday()): b is BookingRow {
  return Boolean(
    b && b.kind === "booking" && b.status !== "cancelled" && (b.status === "confirmed" || b.paymentStatus === "paid") && b.checkIn <= today && b.checkOut >= today,
  );
}

export async function getFolio(reference: string): Promise<Folio | null> {
  const db = await getDb();
  const [row] = await db.query<Folio>(`SELECT ${FOLIO} FROM guest_folios WHERE booking_reference = $1`, [reference]);
  return row ?? null;
}

export async function ordersFor(reference: string): Promise<FolioOrder[]> {
  const db = await getDb();
  return db.query<FolioOrder>(`SELECT ${ORDER} FROM folio_orders WHERE booking_reference = $1 ORDER BY created_at, id`, [reference]);
}

// Opens the guest's bill and makes their QR code (or returns the one they already have)
export async function openFolio(reference: string, staffName: string): Promise<Folio> {
  const booking = await getBooking(reference);
  if (!staying(booking)) throw new FolioError("A bill can be opened only for a confirmed guest who is staying now.");
  const db = await getDb();
  const token = randomBytes(24).toString("base64url");
  await db.query(`INSERT INTO guest_folios (booking_reference, token, created_by) VALUES ($1, $2, $3) ON CONFLICT (booking_reference) DO NOTHING`, [
    reference,
    token,
    staffName,
  ]);
  const folio = (await getFolio(reference))!;
  if (folio.closedAt) throw new FolioError("This guest has already checked out.");
  return folio;
}

// The guest's order page (from their QR code): only while they stay and the bill is open
export async function folioByToken(token: string) {
  if (!validToken(token)) return null;
  const db = await getDb();
  const [folio] = await db.query<Folio>(`SELECT ${FOLIO} FROM guest_folios WHERE token = $1`, [token]);
  if (!folio || folio.closedAt) return null;
  const booking = await getBooking(folio.bookingReference);
  if (!staying(booking)) return null;
  return { folio, booking };
}

type LineInput = { itemId?: unknown; qty?: unknown; name?: unknown; price?: unknown };

// Prices always come from the price list on the server. Staff can also add a line of their
// own (e.g. laundry) with a name and price.
function priceLines(input: unknown, catalog: PosItem[], staff: boolean): OrderLine[] {
  if (!Array.isArray(input) || input.length === 0) throw new FolioError("Please choose at least one item.");
  if (input.length > MAX_LINES) throw new FolioError(`Please order at most ${MAX_LINES} different items at a time.`);
  return input.map((raw: LineInput) => {
    const qty = Number(raw?.qty ?? 1);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) throw new FolioError(`Please choose a quantity from 1 to ${MAX_QTY}.`);
    if (typeof raw?.itemId === "string" && raw.itemId) {
      const item = catalog.find((i) => i.id === raw.itemId);
      if (!item) throw new FolioError("One of the items is no longer on the menu. Please refresh the page.");
      return { itemId: item.id, name: item.name, unitCents: item.priceCents, qty, unit: item.unit };
    }
    const name = typeof raw?.name === "string" ? raw.name.trim().replace(/\s+/g, " ") : "";
    // A guest can ask for something that isn't on the menu (tissues, water...). They can't set a
    // price: Reception sets it when accepting the order (0 if free).
    if (!staff) {
      if (!name || name.length > MAX_REQUEST_LENGTH) throw new FolioError(`Please write what you need in up to ${MAX_REQUEST_LENGTH} letters.`);
      return { itemId: null, name, unitCents: 0, qty, unit: null, request: true };
    }
    const price = Number(raw?.price);
    if (!name || name.length > 100) throw new FolioError("Please enter a name for the item (up to 100 characters).");
    if (!Number.isFinite(price) || price <= 0 || price > 10000) throw new FolioError(`Please enter a price in USD for "${name}".`);
    return { itemId: null, name, unitCents: Math.round(price * 100), qty, unit: null };
  });
}

// A new order. From the guest's QR code it waits for staff to accept it; from the cashier it
// goes straight onto the bill.
export async function placeOrder(input: { reference: string; lines: unknown; note?: unknown; staffName?: string }): Promise<FolioOrder> {
  const staff = Boolean(input.staffName);
  const booking = await getBooking(input.reference);
  if (!staying(booking)) throw new FolioError("Orders can be added only while the guest is staying.");
  const folio = await getFolio(input.reference);
  if (folio?.closedAt) throw new FolioError("This guest has already checked out.");
  const note = typeof input.note === "string" ? input.note.trim() : "";
  if (note.length > 300) throw new FolioError("Please keep the note under 300 characters.");
  const lines = priceLines(input.lines, forMealPlan(await posCatalog(), booking.mealPlan), staff);
  const total = lines.reduce((n, l) => n + l.unitCents * l.qty, 0);

  // Timed activities in the order (kayaking, pool table...) wait for the guest or staff to choose
  // a time. More kayaks / bikes than fit at once are split into groups.
  const timed = await timedExperiences();
  const activities = lines.flatMap((l) => {
    // "exp:swan-boat" or, for a price option, "exp:swan-boat:1" (booked for that option's length)
    const [, slug, option] = l.itemId?.match(/^exp:([^:]+)(?::(\d+))?$/) ?? [];
    const found = slug ? timed.find((x) => x.slug === slug) : undefined;
    const e = found && option !== undefined ? (withOption(found, Number(option)) as typeof found) : found;
    if (!e) return [];
    const count = e.perUnit ? l.qty : 1;
    return groups(count, capacityOf(e)).map((units) => ({ experience: e, units, source: (staff ? "staff" : "guest") as "staff" | "guest" }));
  });

  const db = await getDb();
  return db.transaction(async (query) => {
    const [order] = await query<FolioOrder>(
      staff
        ? `INSERT INTO folio_orders (booking_reference, source, status, lines, total_cents, note, created_by, accepted_by, accepted_at)
           VALUES ($1, 'staff', 'accepted', $2::text::jsonb, $3, $4, $5, $5, now()) RETURNING ${ORDER}`
        : `INSERT INTO folio_orders (booking_reference, source, status, lines, total_cents, note, created_by)
           VALUES ($1, 'guest', 'new', $2::text::jsonb, $3, $4, $5) RETURNING ${ORDER}`,
      [input.reference, JSON.stringify(lines), total, note, staff ? input.staffName : "guest"],
    );
    await reserveActivities(query, input.reference, activities.map((a) => ({ ...a, orderId: order.id })), input.staffName ?? "guest");
    return order;
  });
}

export type OrderAction = "accept" | "done" | "cancel";

// Staff accept a guest's order (it goes on the bill), mark it served, or cancel it.
// Reception's prices (USD) for a guest's requests, by line number: { "2": 1.5, "3": 0 }
function priceRequests(lines: OrderLine[], prices: unknown): OrderLine[] {
  const given = (prices && typeof prices === "object" ? prices : {}) as Record<string, unknown>;
  return lines.map((l, i) => {
    if (!needsPrice(l)) return l;
    const raw = given[String(i)];
    const price = raw === "" || raw === null || raw === undefined ? NaN : Number(raw);
    if (!Number.isFinite(price) || price < 0 || price > 10000) throw new FolioError(`Please enter a price in USD for "${l.name}" (0 if it's free).`);
    return { ...l, unitCents: Math.round(price * 100), priced: true };
  });
}

// prices: for accepting an order with guest requests - see priceRequests
export async function updateOrder(id: number, action: OrderAction, staffName: string, reason = "", prices?: unknown): Promise<FolioOrder> {
  if (!Number.isInteger(id)) throw new FolioError("Order not found.");
  if (reason.length > 200) throw new FolioError("Please keep the reason under 200 characters.");
  const db = await getDb();
  const [current] = await db.query<FolioOrder>(`SELECT ${ORDER} FROM folio_orders WHERE id = $1`, [id]);
  if (!current) throw new FolioError("Order not found.");
  const folio = await getFolio(current.bookingReference);
  if (folio?.closedAt) throw new FolioError("This guest has already checked out, so the bill can't change.");
  const booking = await getBooking(current.bookingReference);
  if (action !== "cancel" && (!booking || booking.status === "cancelled")) throw new FolioError("This booking was cancelled, so the order can't be added to a bill.");

  const allowed: Record<OrderAction, string[]> = { accept: ["new"], done: ["new", "accepted"], cancel: ["new", "accepted"] };
  if (!allowed[action].includes(current.status)) throw new FolioError(`This order is already ${current.status === "done" ? "served" : current.status}.`);
  // Going on the bill: the guest's requests need their prices first
  const priced = action !== "cancel" && current.lines.some(needsPrice) ? priceRequests(current.lines, prices) : null;
  // $1 id, $2 the status it had, $3 staff name or the reason, ($4 lines, $5 total when priced)
  const repriced = priced ? `, lines = $4::text::jsonb, total_cents = $5` : "";
  const set =
    action === "accept"
      ? `status = 'accepted', accepted_by = $3, accepted_at = now()`
      : action === "done"
        ? `status = 'done', done_at = now(), accepted_by = CASE WHEN accepted_at IS NULL THEN $3 ELSE accepted_by END, accepted_at = COALESCE(accepted_at, now())`
        : `status = 'cancelled', cancelled_at = now(), cancel_reason = $3`;
  // Only if nobody else changed it in the meantime
  const [order] = await db.query<FolioOrder>(`UPDATE folio_orders SET ${set}${repriced} WHERE id = $1 AND status = $2 RETURNING ${ORDER}`, [
    id,
    current.status,
    action === "cancel" ? reason : staffName,
    ...(priced ? [JSON.stringify(priced), priced.reduce((n, l) => n + l.unitCents * l.qty, 0)] : []),
  ]);
  if (!order) throw new FolioError("Someone else just changed this order. Please refresh.");
  return order;
}

export async function markGuestNotified(id: number, how: string) {
  const db = await getDb();
  await db.query(`UPDATE folio_orders SET guest_notified = $2 WHERE id = $1`, [id, how]);
}

export const paymentMethods = ["cash", "card", "bank-transfer"] as const;

// Check-out: the guest pays what is still due and the bill closes (their QR code stops working).
export async function closeFolio(reference: string, input: { method: string; currency: string; rate: number | null }, staffName: string) {
  const booking = await getBooking(reference);
  if (!booking || booking.kind !== "booking" || booking.status === "cancelled") throw new FolioError("Booking not found.");
  if (!paymentMethods.includes(input.method as (typeof paymentMethods)[number])) throw new FolioError("Please choose how the guest paid.");
  const currency = input.currency === "LKR" ? "LKR" : "USD";
  if (currency === "LKR" && !(input.rate && input.rate > 50 && input.rate < 5000)) throw new FolioError("Please enter the LKR rate used.");
  const orders = await ordersFor(reference);
  if (orders.some((o) => o.status === "new")) throw new FolioError("Some orders are still waiting. Accept or cancel them first.");
  const settings = await getPosSettings();
  const serviceRate = settings.serviceCharge ? settings.serviceRate : 0;
  const bill = billFor(booking, orders, serviceRate);

  const db = await getDb();
  const token = randomBytes(24).toString("base64url");
  // A guest whose bill was never opened can still check out here
  await db.query(`INSERT INTO guest_folios (booking_reference, token, created_by) VALUES ($1, $2, $3) ON CONFLICT (booking_reference) DO NOTHING`, [
    reference,
    token,
    staffName,
  ]);
  const [closed] = await db.query<Folio>(
    `UPDATE guest_folios SET closed_at = now(), closed_by = $2, paid_cents = $3, paid_method = $4, paid_currency = $5, paid_rate = $6,
            service_rate = $7
       WHERE booking_reference = $1 AND closed_at IS NULL RETURNING ${FOLIO}`,
    [reference, staffName, bill.dueCents, input.method, currency, currency === "LKR" ? input.rate : null, serviceRate || null],
  );
  if (!closed) throw new FolioError("This guest has already checked out.");
  return { folio: closed, bill };
}

// ---------- Finding a guest ----------

export type GuestMatch = { booking: BookingRow; stayName: string; when: "staying" | "upcoming" | "past" | "cancelled"; folio: Folio | null };

// Reception looks a guest up by name, booking reference, phone, email or room. Guests staying
// now come first, then upcoming stays, then past ones, and cancelled bookings last.
export async function findGuests(q: string): Promise<GuestMatch[]> {
  const text = q.trim().slice(0, 100);
  if (text.length < 2) return [];
  const today = sriLankaToday();
  const stays = await getStays();
  const roomSlugs = stays.filter((s) => s.name.toLowerCase().includes(text.toLowerCase())).map((s) => s.slug);
  // 077 123 4567 and +94 77 123 4567 are the same number: compare the last 9 digits
  const allDigits = text.replace(/\D/g, "");
  const digits = allDigits.length >= 9 ? allDigits.slice(-9) : allDigits.replace(/^0+/, "");
  const like = `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const db = await getDb();
  const rows = await db.query<{ reference: string }>(
    `SELECT reference FROM bookings
      WHERE kind = 'booking'
        AND (guest_name ILIKE $1 OR reference ILIKE $1 OR guest_email ILIKE $1 OR stay_slug = ANY($2::text[])
             OR ($3 <> '' AND regexp_replace(guest_phone, '[^0-9]', '', 'g') LIKE '%' || $3 || '%'))
      ORDER BY (status <> 'cancelled' AND check_in <= $4::date AND check_out >= $4::date) DESC,
               (status <> 'cancelled') DESC, (check_in > $4::date) DESC, check_in DESC
      LIMIT 30`,
    [like, roomSlugs, digits.length >= 4 ? digits : "", today],
  );
  return Promise.all(
    rows.map(async ({ reference }) => {
      const [booking, folio] = await Promise.all([getBooking(reference), getFolio(reference)]);
      const b = booking!;
      const when = b.status === "cancelled" ? "cancelled" : b.checkIn > today ? "upcoming" : b.checkOut < today || folio?.closedAt ? "past" : "staying";
      return { booking: b, stayName: stays.find((s) => s.slug === b.staySlug)?.name ?? b.staySlug, when, folio };
    }),
  );
}

// The booking a guest's QR code belongs to (Reception scans it at the cashier)
export async function referenceByToken(token: string): Promise<string | null> {
  if (!validToken(token)) return null;
  const db = await getDb();
  const [row] = await db.query<{ reference: string }>(`SELECT booking_reference AS reference FROM guest_folios WHERE token = $1`, [token]);
  return row?.reference ?? null;
}

export type InHouse = { booking: BookingRow; stayName: string; folio: Folio | null; bill: Bill; waiting: number };

// Guests staying now (and those leaving today whose bill is still open), for Reception
export async function inHouseGuests(): Promise<InHouse[]> {
  const today = sriLankaToday();
  const db = await getDb();
  const refs = await db.query<{ reference: string }>(
    `SELECT b.reference FROM bookings b LEFT JOIN guest_folios f ON f.booking_reference = b.reference
      WHERE b.kind = 'booking' AND b.status <> 'cancelled' AND (b.status = 'confirmed' OR b.payment_status = 'paid')
        AND b.check_in <= $1::date AND b.check_out >= $1::date AND f.closed_at IS NULL
      ORDER BY b.stay_slug, b.check_in`,
    [today],
  );
  const settings = await getPosSettings();
  return Promise.all(
    refs.map(async ({ reference }) => {
      const [booking, folio, orders] = await Promise.all([getBooking(reference), getFolio(reference), ordersFor(reference)]);
      return {
        booking: booking!,
        stayName: (await getStay(booking!.staySlug))?.name ?? booking!.staySlug,
        folio,
        bill: billFor(booking!, orders, serviceRateFor(folio, settings)),
        waiting: orders.filter((o) => o.status === "new").length,
      };
    }),
  );
}

export type BoardOrder = FolioOrder & { guestName: string; staySlug: string; guestEmail: string; guestPhone: string };

// Orders for the staff screen: everything waiting or still to serve (for guests still staying),
// and the last 18 hours' orders
export async function boardOrders(): Promise<BoardOrder[]> {
  const db = await getDb();
  return db.query<BoardOrder>(
    `SELECT ${orderColumns("o.")}, b.guest_name AS "guestName", b.stay_slug AS "staySlug",
            b.guest_email AS "guestEmail", b.guest_phone AS "guestPhone"
       FROM folio_orders o JOIN bookings b ON b.reference = o.booking_reference
            LEFT JOIN guest_folios f ON f.booking_reference = o.booking_reference
      WHERE (o.status IN ('new', 'accepted') AND b.status <> 'cancelled' AND f.closed_at IS NULL)
         OR (o.status IN ('done', 'cancelled') AND o.created_at > now() - interval '18 hours')
      ORDER BY o.created_at DESC, o.id DESC LIMIT 200`,
  );
}
