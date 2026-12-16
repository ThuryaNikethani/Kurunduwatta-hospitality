// Emails about guest orders and bills (server only). A failed email never undoes the order.
import { getStay } from "./cms";
import { inbox, sendEmail } from "./email";
import { billToGuest, newOrderToHotel, orderAcceptedToGuest, orderCancelledToGuest, type OrderEmailData } from "./email-templates";
import { billForBooking, getFolio, markGuestNotified, ordersFor } from "./folio";
import { billRows, money, type FolioOrder } from "./pos";
import { getBooking, type BookingRow } from "./reservations";
import { siteI18nFor } from "./i18n/site-dictionaries";

async function orderData(order: FolioOrder, booking: BookingRow): Promise<OrderEmailData> {
  return {
    orderId: order.id,
    reference: booking.reference,
    guestName: booking.guestName,
    stayName: (await getStay(booking.staySlug))?.name ?? booking.staySlug,
    lines: order.lines,
    totalCents: order.totalCents,
    note: order.note,
  };
}

// The villa team hear about a new order from a guest's QR code
export async function emailNewOrder(order: FolioOrder, origin: string) {
  try {
    const booking = await getBooking(order.bookingReference);
    if (!booking) return;
    await sendEmail({ to: inbox.orders(), ...newOrderToHotel({ ...(await orderData(order, booking)), boardUrl: `${origin}/admin/pos` }) });
  } catch (error) {
    console.error("New order email failed", error);
  }
}

// Tells the guest their order was accepted (now on the bill) or cancelled.
// Returns how the guest was told, for the staff screen ("" = no email address).
export async function emailOrderUpdate(order: FolioOrder, origin: string): Promise<{ emailed: string | null; emailError: string | null }> {
  try {
    const booking = await getBooking(order.bookingReference);
    if (!booking?.guestEmail) return { emailed: null, emailError: null };
    const data = await orderData(order, booking);
    const i = await siteI18nFor(booking.language); // in the language the guest booked in
    let message;
    if (order.status === "cancelled") {
      message = orderCancelledToGuest({ ...data, reason: order.cancelReason || "Not available right now" }, i);
    } else {
      const [folio, orders] = await Promise.all([getFolio(booking.reference), ordersFor(booking.reference)]);
      message = orderAcceptedToGuest({
        ...data,
        billCents: (await billForBooking(booking, orders, folio)).dueCents,
        orderUrl: folio && !folio.closedAt ? `${origin}/order/${folio.token}` : undefined,
      }, i);
    }
    await sendEmail({ to: booking.guestEmail, ...message });
    await markGuestNotified(order.id, `email ${booking.guestEmail}`);
    return { emailed: booking.guestEmail, emailError: null };
  } catch (error) {
    console.error("Order update email failed", error);
    return { emailed: null, emailError: "The guest couldn't be emailed. Please tell them another way." };
  }
}

// The final bill to the guest at check-out
export async function emailBill(reference: string, paid: string): Promise<{ emailed: string | null; emailError: string | null }> {
  try {
    const booking = await getBooking(reference);
    if (!booking?.guestEmail) return { emailed: null, emailError: null };
    const stayName = (await getStay(booking.staySlug))?.name ?? booking.staySlug;
    const orders = await ordersFor(reference);
    const bill = await billForBooking(booking, orders);
    const i = await siteI18nFor(booking.language);
    await sendEmail({
      to: booking.guestEmail,
      ...billToGuest({
        reference,
        guestName: booking.guestName,
        stayName,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        rows: billRows(i.messageT(stayName), orders, bill, i.t),
        dueCents: bill.dueCents,
        paid,
      }, i),
    });
    return { emailed: booking.guestEmail, emailError: null };
  } catch (error) {
    console.error("Bill email failed", error);
    return { emailed: null, emailError: "The bill couldn't be emailed. Please print it instead." };
  }
}

// "Paid by card, LKR 45,000 at USD 1 = LKR 300.00"
export function paidNote(method: string, cents: number, currency: string, rate: number | null) {
  const how = { cash: "cash", card: "card", "bank-transfer": "bank transfer" }[method] ?? method;
  if (currency === "LKR" && rate) return `Paid by ${how}, ${money(cents, { currency: "LKR", rate })} at USD 1 = LKR ${rate.toFixed(2)}`;
  return `Paid by ${how}, ${money(cents)}`;
}
