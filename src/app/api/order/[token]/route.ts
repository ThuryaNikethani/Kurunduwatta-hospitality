import { NextResponse } from "next/server";
import { FolioError, billForBooking, folioByToken, ordersFor, placeOrder } from "@/lib/folio";
import { emailNewOrder } from "@/lib/folio-mail";
import { siteOrigin } from "@/lib/payments";
import { rateLimit } from "@/lib/rate-limit";

type Props = { params: Promise<{ token: string }> };

const gone = () => NextResponse.json({ error: "This link can no longer be used. Please ask Reception." }, { status: 404 });

// GET /api/order/<token> - the guest's orders and bill so far (their page checks this every few seconds)
export async function GET(request: Request, { params }: Props) {
  const limited = rateLimit(request, "guest-order-view", 120, 600);
  if (limited) return limited;
  const found = await folioByToken((await params).token);
  if (!found) return gone();
  const orders = await ordersFor(found.booking.reference);
  return NextResponse.json(
    {
      orders: orders.map((o) => ({ id: o.id, status: o.status, lines: o.lines, totalCents: o.totalCents, note: o.note, createdAt: o.createdAt, cancelReason: o.cancelReason })),
      bill: await billForBooking(found.booking, orders, found.folio),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

// POST /api/order/<token> - a guest orders from their room with their QR code.
// The order waits for staff to accept it before it is added to the bill.
export async function POST(request: Request, { params }: Props) {
  const limited = rateLimit(request, "guest-order", 15, 600);
  if (limited) return limited;
  let body: { lines?: unknown; note?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const found = await folioByToken((await params).token);
  if (!found) return gone();
  try {
    const order = await placeOrder({ reference: found.booking.reference, lines: body.lines, note: body.note });
    await emailNewOrder(order, siteOrigin(request));
    return NextResponse.json({ id: order.id }, { status: 201 });
  } catch (error) {
    if (error instanceof FolioError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Guest order failed", error);
    return NextResponse.json({ error: "Couldn't send the order. Please try again or call Reception." }, { status: 500 });
  }
}
