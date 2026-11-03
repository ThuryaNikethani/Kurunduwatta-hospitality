// "My booking" links for guests (server only): a signed token with the booking
// reference and the guest's email, valid for 2 hours.
import { signToken, verifyToken } from "./payments/token";
import { getBooking, type BookingRow } from "./reservations";

type GuestToken = { reference: string; email: string };
const LINK_SECONDS = 60 * 60 * 2;

const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// The booking with this reference, if it belongs to this email (website or staff booking with an email).
export async function findGuestBooking(reference: string, email: string): Promise<BookingRow | null> {
  if (!reference.trim() || !email.trim()) return null;
  const booking = await getBooking(reference.trim().toUpperCase()).catch(() => null);
  return booking && booking.kind === "booking" && booking.guestEmail && sameEmail(booking.guestEmail, email) ? booking : null;
}

export const guestToken = (booking: BookingRow) =>
  signToken<GuestToken>({ reference: booking.reference, email: booking.guestEmail }, LINK_SECONDS, "guest");

// The booking a guest token opens, if it still belongs to that email.
export async function bookingForToken(token: string | null | undefined): Promise<BookingRow | null> {
  const link = verifyToken<GuestToken>(token, "guest");
  return link ? findGuestBooking(link.reference, link.email) : null;
}
