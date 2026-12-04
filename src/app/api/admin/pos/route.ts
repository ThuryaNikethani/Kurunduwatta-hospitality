import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin-auth";
import { FolioError, boardOrders, closeFolio, getFolio, openFolio, placeOrder, referenceByToken, savePosSettings, updateOrder, type OrderAction } from "@/lib/folio";
import { emailBill, emailOrderUpdate, paidNote } from "@/lib/folio-mail";
import { siteOrigin } from "@/lib/payments";
import { logActivity } from "@/lib/staff";

// GET /api/admin/pos - orders for the staff screen (it checks every few seconds)
export async function GET() {
  if (!(await getAdmin())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  return NextResponse.json({ orders: await boardOrders() }, { headers: { "Cache-Control": "no-store" } });
}

type Body = {
  action?: string;
  id?: number;
  reason?: string;
  prices?: unknown;
  reference?: string;
  lines?: unknown;
  note?: unknown;
  method?: string;
  currency?: string;
  rate?: number;
  emailGuest?: boolean;
  serviceCharge?: boolean;
  serviceRate?: number;
  token?: string;
};

// POST /api/admin/pos
//   accept / done / cancel an order (accepting or cancelling emails the guest)
//   add      - the cashier adds an order straight to a guest's bill
//   open     - open a guest's bill and make their QR code
//   checkout - the guest pays and the bill closes
//   email-bill
//   settings - service charge on orders (on/off and %)
//   find-token - which guest a scanned QR code belongs to
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  let body: Body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const origin = siteOrigin(request);
  const reference = typeof body.reference === "string" ? body.reference : "";

  try {
    switch (body.action) {
      case "accept":
      case "done":
      case "cancel": {
        const order = await updateOrder(Number(body.id), body.action as OrderAction, admin.name, typeof body.reason === "string" ? body.reason.trim() : "", body.prices);
        const verb = { accept: "Accepted order", done: "Served order", cancel: "Cancelled order" }[body.action];
        await logActivity(admin.name, verb, order.bookingReference, `#${order.id}`);
        const email = body.action === "done" ? { emailed: null, emailError: null } : await emailOrderUpdate(order, origin);
        return NextResponse.json({ order, ...email });
      }
      case "add": {
        const order = await placeOrder({ reference, lines: body.lines, note: body.note, staffName: admin.name });
        await logActivity(admin.name, "Added to guest bill", reference, `#${order.id}`);
        const email = body.emailGuest === false ? { emailed: null, emailError: null } : await emailOrderUpdate(order, origin);
        return NextResponse.json({ order, ...email }, { status: 201 });
      }
      case "open": {
        const folio = await openFolio(reference, admin.name);
        await logActivity(admin.name, "Opened guest bill", reference);
        return NextResponse.json({ token: folio.token });
      }
      case "checkout": {
        const rate = body.rate === undefined || body.rate === null ? null : Number(body.rate);
        const { folio, bill } = await closeFolio(reference, { method: String(body.method ?? ""), currency: String(body.currency ?? "USD"), rate }, admin.name);
        const note = paidNote(folio.paidMethod, bill.dueCents, folio.paidCurrency, folio.paidRate);
        await logActivity(admin.name, "Checked out", reference, note);
        const email = body.emailGuest === false ? { emailed: null, emailError: null } : await emailBill(reference, note);
        return NextResponse.json({ ok: true, ...email });
      }
      case "email-bill": {
        const folio = await getFolio(reference);
        if (!folio?.closedAt) return NextResponse.json({ error: "The bill is emailed after check-out." }, { status: 400 });
        const email = await emailBill(reference, paidNote(folio.paidMethod, folio.paidCents, folio.paidCurrency, folio.paidRate));
        if (!email.emailed) return NextResponse.json({ error: email.emailError ?? "This guest has no email address." }, { status: 400 });
        return NextResponse.json(email);
      }
      case "find-token": {
        const found = await referenceByToken(typeof body.token === "string" ? body.token : "");
        if (!found) return NextResponse.json({ error: "This QR code isn't a guest's ordering code." }, { status: 404 });
        return NextResponse.json({ reference: found });
      }
      case "settings": {
        const settings = await savePosSettings(body, admin.name);
        await logActivity(admin.name, "Changed the service charge on orders", "pos", settings.serviceCharge ? `${settings.serviceRate}%` : "off");
        return NextResponse.json({ settings });
      }
      default:
        return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
  } catch (error) {
    if (error instanceof FolioError) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error("POS action failed", error);
    return NextResponse.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}
