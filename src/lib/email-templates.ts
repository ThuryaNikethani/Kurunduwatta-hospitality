// Email content for the villa team and for guests (server only).
import { site } from "./site";
import { formatPrice, mealPlanLabels, type Quote } from "./pricing";
import type { EmailMessage } from "./email";
import type { PaymentOrder } from "./payments/types";

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Row = [label: string, value: string | number | null | undefined];
type Action = { label: string; url: string; note?: string };

// Builds plain-text and simple HTML versions of the same message,
// with an optional button (e.g. "Pay your advance").
function compose(heading: string, intro: string, rows: Row[], footer = "", action?: Action): Pick<EmailMessage, "text" | "html"> {
  const filled = rows.filter(([, v]) => v !== "" && v !== null && v !== undefined) as [string, string | number][];
  const text = [
    heading,
    "",
    intro,
    "",
    ...filled.map(([l, v]) => `${l}: ${v}`),
    action ? `\n${action.label}: ${action.url}${action.note ? `\n${action.note}` : ""}` : "",
    footer ? `\n${footer}` : "",
  ].join("\n");
  const html = `
<div style="font-family:Arial,sans-serif;color:#13281b;max-width:600px">
  <h2 style="color:#22432d">${escape(heading)}</h2>
  <p>${escape(intro)}</p>
  <table style="border-collapse:collapse;width:100%">
    ${filled
      .map(
        ([l, v]) =>
          `<tr><td style="padding:6px 12px 6px 0;color:#5b685c;vertical-align:top;white-space:nowrap">${escape(l)}</td><td style="padding:6px 0;white-space:pre-wrap">${escape(String(v))}</td></tr>`,
      )
      .join("")}
  </table>
  ${
    action
      ? `<p style="margin-top:28px"><a href="${escape(action.url)}" style="display:inline-block;background:#FFA91A;color:#13281b;padding:14px 28px;text-decoration:none;font-weight:bold;letter-spacing:1px">${escape(action.label)}</a></p>${action.note ? `<p style="color:#5b685c;font-size:13px">${escape(action.note)}</p>` : ""}`
      : ""
  }
  ${footer ? `<p style="margin-top:24px;color:#5b685c">${escape(footer)}</p>` : ""}
  <p style="margin-top:24px;color:#5b685c">${escape(site.name)} · ${escape(site.location)} · ${escape(site.phone)}</p>
</div>`;
  return { text, html };
}

// ---------- Bookings ----------

export type BookingEmailData = {
  reference: string;
  stayName: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  extras: string[];
  experiences: string[];
  offer: string | null;
  quote: Quote;
  payUrl?: string; // link to pay the 50% advance online
  guest: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    country: string;
    arrivalTime: string;
    requests: string;
    payment: string;
  };
};

function bookingRows(b: BookingEmailData): Row[] {
  return [
    ["Reference", b.reference],
    ["Room / villa", b.stayName],
    ["Check-in", b.checkIn],
    ["Check-out", b.checkOut],
    ["Nights", b.quote.nights],
    ["Guests", `${b.adults} adult(s)${b.children ? `, ${b.children} child(ren)` : ""}`],
    ["Meal plan", mealPlanLabels[b.quote.mealPlan]],
    ["Offer", b.offer],
    ["Extras", b.extras.join(", ")],
    ["Experiences", b.experiences.join(", ")],
    ["Estimated total", `${formatPrice(b.quote.total)} (incl. service charge ${formatPrice(b.quote.serviceCharge)})`],
    ["Payment (50% advance)", b.guest.payment === "deposit" ? "Card" : "Bank transfer"],
  ];
}

export function bookingToHotel(b: BookingEmailData): Omit<EmailMessage, "to"> {
  const g = b.guest;
  return {
    subject: `New booking request ${b.reference}: ${b.stayName}, ${b.checkIn}`,
    replyTo: g.email,
    ...compose("New booking request", "A guest has sent a booking request through the website. Please confirm availability and send payment details.", [
      ...bookingRows(b),
      ["Guest", `${g.firstName} ${g.lastName}`],
      ["Email", g.email],
      ["Phone / WhatsApp", g.phone],
      ["Country", g.country],
      ["Arrival time", g.arrivalTime],
      ["Special requests", g.requests],
    ]),
  };
}

export function bookingToGuest(b: BookingEmailData): Omit<EmailMessage, "to"> {
  const card = b.guest.payment === "deposit";
  const advance = formatPrice(Math.round(b.quote.total * 50) / 100);
  return {
    subject: `We received your booking request ${b.reference} | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      `Thank you, ${b.guest.firstName}!`,
      "We have received your booking request. Our team will check availability and confirm by email. A 50% advance payment confirms your reservation; the balance is settled on arrival.",
      bookingRows(b),
      `Questions? Call or WhatsApp ${site.phone}, or reply to this email.`,
      b.payUrl
        ? {
            label: card ? `Pay your ${advance} advance` : `Prefer to pay by card? Pay ${advance} online`,
            url: b.payUrl,
            note: "This secure payment link is valid for 48 hours. If it has expired, contact us and we'll send a new one.",
          }
        : undefined,
    ),
  };
}

// ---------- Enquiries ----------

export type EnquiryEmailData = {
  name: string;
  email: string;
  phone: string;
  arrival: string;
  guests: string;
  message: string;
};

export function enquiryToHotel(e: EnquiryEmailData): Omit<EmailMessage, "to"> {
  return {
    subject: `New enquiry from ${e.name}`,
    replyTo: e.email,
    ...compose("New website enquiry", "A guest has sent an enquiry through the contact form. Reply to this email to answer them.", [
      ["Name", e.name],
      ["Email", e.email],
      ["Phone", e.phone],
      ["Arrival", e.arrival],
      ["Guests", e.guests],
      ["Message", e.message],
    ]),
  };
}

// ---------- Staff ----------

export function passwordResetToStaff(name: string, url: string): Omit<EmailMessage, "to"> {
  return {
    subject: `Reset your admin password | ${site.name}`,
    ...compose(
      `Hello ${name},`,
      "Someone asked to reset the password for your Kurunduwatta Villa admin account. If it was you, use the button below to choose a new password.",
      [],
      "If you didn't ask for this, you can ignore this email - your password stays the same.",
      { label: "Choose a new password", url, note: "This link works once and expires in 1 hour." },
    ),
  };
}

export function enquiryToGuest(e: EnquiryEmailData): Omit<EmailMessage, "to"> {
  return {
    subject: `We received your enquiry | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      `Thank you, ${e.name}!`,
      "We have received your enquiry and will get back to you soon.",
      [["Your message", e.message]],
      `For urgent questions, call or WhatsApp ${site.phone}.`,
    ),
  };
}

// ---------- Reviews & feedback ----------

export type ReviewEmailData = {
  kind: "review" | "feedback";
  rating: number;
  title: string;
  text: string;
  name: string;
  email: string;
  origin: string;
  stayedOn: string;
  tripType: string;
  stayName: string;
  bookingReference: string;
};

export function reviewToHotel(r: ReviewEmailData): Omit<EmailMessage, "to"> {
  const isReview = r.kind === "review";
  return {
    subject: isReview ? `New review to approve: ${r.rating}★ from ${r.name}` : `Private feedback: ${r.rating}★ from ${r.name}`,
    replyTo: r.email,
    ...compose(
      isReview ? "New public review (waiting for approval)" : "New private feedback",
      isReview
        ? "A guest submitted a review on the website. It is not published until you approve it in the admin panel (Admin → Reviews)."
        : "A guest sent private feedback. It is only for the villa team and is not published.",
      [
        ["Rating", `${r.rating} / 5`],
        ["Title", r.title],
        [isReview ? "Review" : "Feedback", r.text],
        ["Name", r.name],
        ["Email", r.email],
        ["From", r.origin],
        ["Stayed", r.stayedOn],
        ["Trip type", r.tripType],
        ["Room / villa", r.stayName],
        ["Booking reference", r.bookingReference],
      ],
    ),
  };
}

// ---------- Payments ----------

const usd = (cents: number) => `USD ${(cents / 100).toFixed(2)}`;

function paymentRows(order: PaymentOrder, transactionId: string): Row[] {
  const full = order.kind === "full";
  return [
    ["Booking reference", order.reference],
    full ? ["Paid now", usd(order.amountCents)] : ["Advance paid (50%)", usd(order.amountCents)],
    ["Booking total", usd(order.totalCents)],
    full ? ["Still to pay", "Nothing - paid in full"] : ["Balance due on arrival", usd(order.totalCents - order.amountCents)],
    ["Room / villa", order.stayName],
    ["Check-in", order.checkIn],
    ["Check-out", order.checkOut],
    ["Transaction ID", transactionId],
  ];
}

export function paymentToHotel(order: PaymentOrder, gateway: string, transactionId: string): Omit<EmailMessage, "to"> {
  return {
    subject: `${order.kind === "full" ? "Payment" : "Advance"} received for ${order.reference}: ${usd(order.amountCents)}`,
    replyTo: order.guestEmail,
    ...compose(
      order.kind === "full" ? "Walk-in payment received" : "Advance payment received",
      order.kind === "full"
        ? `Walk-in guest ${order.guestName} paid booking ${order.reference} in full online through the ${gateway}.`
        : `The 50% advance for booking ${order.reference} was paid online through the ${gateway}. Please confirm the reservation with the guest.`,
      [...paymentRows(order, transactionId), ["Guest", order.guestName], ["Email", order.guestEmail], ["Phone", order.guestPhone]],
    ),
  };
}

export function paymentReceiptToGuest(order: PaymentOrder, transactionId: string): Omit<EmailMessage, "to"> {
  return {
    subject: `Payment receipt for ${order.reference} | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      `Thank you, ${order.guestName.split(" ")[0]}!`,
      order.kind === "full"
        ? "We have received your payment. Your receipt is attached as a PDF."
        : "We have received your 50% advance payment. Your receipt is attached as a PDF. The remaining balance is settled on arrival.",
      paymentRows(order, transactionId),
      `Questions? Call or WhatsApp ${site.phone}, or reply to this email.`,
    ),
  };
}

// ---------- Booking status changes (sent when staff confirm or cancel in /admin) ----------

export type BookingStatusEmailData = {
  reference: string;
  guestName: string;
  stayName: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  mealPlan: keyof typeof mealPlanLabels;
  totalCents: number;
  advanceCents: number;
  advancePaid: boolean;
  payUrl?: string; // card payment link while the advance is unpaid
};

const nightsOf = (checkIn: string, checkOut: string) =>
  Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86_400_000);

export function bookingConfirmedToGuest(b: BookingStatusEmailData): Omit<EmailMessage, "to"> {
  const first = b.guestName.trim().split(/\s+/)[0] || "there";
  return {
    subject: `Your booking ${b.reference} is confirmed | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      `Your booking is confirmed, ${first}!`,
      `We look forward to welcoming you to ${site.name}. Here are your booking details.`,
      [
        ["Reference", b.reference],
        ["Room / villa", b.stayName],
        ["Check-in", `${b.checkIn}, from ${site.checkIn}`],
        ["Check-out", `${b.checkOut}, by ${site.checkOut}`],
        ["Nights", nightsOf(b.checkIn, b.checkOut)],
        ["Guests", `${b.adults} adult(s)${b.children ? `, ${b.children} child(ren)` : ""}`],
        ["Meal plan", mealPlanLabels[b.mealPlan] ?? b.mealPlan],
        ["Booking total", usd(b.totalCents)],
        [
          "50% advance",
          b.advancePaid ? `${usd(b.advanceCents)} received, thank you` : `${usd(b.advanceCents)} still to pay`,
        ],
        ["Balance due on arrival", usd(b.totalCents - b.advanceCents)],
        ["Address", site.location],
        ["Map", site.googleReview],
        ["Free for you", "A visit to the Athukorala Tea Factory with tea tasting. Ask at Reception."],
      ],
      `Questions or a change of plans? Call or WhatsApp ${site.phone}, or reply to this email.`,
      !b.advancePaid && b.payUrl
        ? {
            label: `Pay your ${usd(b.advanceCents)} advance`,
            url: b.payUrl,
            note: "Paying the advance secures your reservation. This secure link is valid for 48 hours.",
          }
        : undefined,
    ),
  };
}

// Sent when Reception books a walk-in guest (arrived without a booking). A walk-in pays the
// whole stay, so the payment line says what is paid and what is still due.
export function walkInConfirmedToGuest(
  b: BookingStatusEmailData & { amountDueCents: number; extras?: string[]; experiences?: string[] },
): Omit<EmailMessage, "to"> {
  const first = b.guestName.trim().split(/\s+/)[0] || "there";
  const paid = b.totalCents - b.amountDueCents;
  const payment =
    b.amountDueCents <= 0
      ? "Paid in full, thank you"
      : paid > 0
        ? `${usd(paid)} received, ${usd(b.amountDueCents)} still to pay`
        : `${usd(b.amountDueCents)} still to pay (by card below, or at Reception)`;
  return {
    subject: `Your stay ${b.reference} is confirmed | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      `Welcome to ${site.name}, ${first}!`,
      "Your room is booked and your stay is confirmed. Here are your booking details.",
      [
        ["Reference", b.reference],
        ["Room / villa", b.stayName],
        ["Check-in", b.checkIn],
        ["Check-out", `${b.checkOut}, by ${site.checkOut}`],
        ["Nights", nightsOf(b.checkIn, b.checkOut)],
        ["Guests", `${b.adults} adult(s)${b.children ? `, ${b.children} child(ren)` : ""}`],
        ["Meal plan", mealPlanLabels[b.mealPlan] ?? b.mealPlan],
        ["Extras", b.extras?.join(", ") ?? ""],
        ["Activities", b.experiences?.join(", ") ?? ""],
        ["Total", usd(b.totalCents)],
        ["Payment", payment],
        ["Free for you", "A visit to the Athukorala Tea Factory with tea tasting. Ask at Reception."],
      ],
      `Need anything during your stay? Call or WhatsApp ${site.phone}, or ask at Reception.`,
      b.amountDueCents > 0 && b.payUrl
        ? { label: `Pay ${usd(b.amountDueCents)} by card`, url: b.payUrl, note: "This secure link is valid for 48 hours. You can also pay at Reception." }
        : undefined,
    ),
  };
}

export function bookingCancelledToGuest(b: BookingStatusEmailData): Omit<EmailMessage, "to"> {
  const first = b.guestName.trim().split(/\s+/)[0] || "there";
  return {
    subject: `Your booking ${b.reference} has been cancelled | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      `Booking cancelled`,
      `Dear ${first}, your booking below has been cancelled. If you didn't expect this, or would like to choose other dates, please contact us and we'll be happy to help.`,
      [
        ["Reference", b.reference],
        ["Room / villa", b.stayName],
        ["Check-in", b.checkIn],
        ["Check-out", b.checkOut],
        ["Advance paid", b.advancePaid ? `${usd(b.advanceCents)} (our team will contact you about it)` : "None"],
      ],
      `Call or WhatsApp ${site.phone}, or reply to this email.`,
    ),
  };
}

// ---------- Guest orders and bills (POS) ----------

export type OrderEmailData = {
  orderId: number;
  reference: string;
  guestName: string;
  stayName: string;
  lines: { name: string; qty: number; unitCents: number; unit: string | null; request?: boolean; priced?: boolean }[];
  totalCents: number;
  note: string;
};

const orderRows = (o: OrderEmailData): Row[] =>
  o.lines.map((l) => [
    `${l.qty} ×`,
    `${l.name}${l.unit ? ` (per ${l.unit})` : ""}${l.request && !l.priced ? " (not on the menu) - price to be set" : ` - ${usd(l.unitCents * l.qty)}`}`,
  ]);

// To the villa team: a guest ordered with their QR code
export function newOrderToHotel(o: OrderEmailData & { boardUrl: string }): Omit<EmailMessage, "to"> {
  return {
    subject: `New order #${o.orderId} - ${o.stayName} (${o.guestName})`,
    ...compose(
      `New order from ${o.stayName}`,
      `${o.guestName} (${o.reference}) ordered from their room. Accept it to add it to their bill.`,
      [...orderRows(o), ["Total", usd(o.totalCents)], ["Note", o.note]],
      "",
      { label: "Open the orders screen", url: o.boardUrl },
    ),
  };
}

// To the guest: their order was accepted and is now on their room bill
export function orderAcceptedToGuest(o: OrderEmailData & { billCents: number; orderUrl?: string }): Omit<EmailMessage, "to"> {
  const first = o.guestName.trim().split(/\s+/)[0] || "there";
  return {
    subject: `Your order #${o.orderId} is confirmed | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      `Order confirmed`,
      `Dear ${first}, we have your order and it has been added to your room bill. You pay the bill when you check out.`,
      [...orderRows(o), ["Order total", usd(o.totalCents)], ["Note", o.note], ["Your bill so far", usd(o.billCents)]],
      `Need anything else? Call or WhatsApp ${site.phone}, or ask at Reception.`,
      o.orderUrl ? { label: "Order more or see your bill", url: o.orderUrl } : undefined,
    ),
  };
}

// To the guest: their order couldn't be taken (not charged)
export function orderCancelledToGuest(o: OrderEmailData & { reason: string }): Omit<EmailMessage, "to"> {
  const first = o.guestName.trim().split(/\s+/)[0] || "there";
  return {
    subject: `Your order #${o.orderId} | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      `Sorry, we couldn't take this order`,
      `Dear ${first}, your order below was cancelled and is not on your bill.`,
      [...orderRows(o), ["Reason", o.reason]],
      `Please call or WhatsApp ${site.phone}, or ask at Reception, and we'll help.`,
    ),
  };
}

export type BillEmailData = {
  reference: string;
  guestName: string;
  stayName: string;
  checkIn: string;
  checkOut: string;
  rows: { label: string; cents: number }[]; // room, paid, each order
  dueCents: number;
  paid: string; // e.g. "Paid by card, LKR 45,000 at USD 1 = LKR 300.00"
};

// To the guest at check-out: their final bill
export function billToGuest(b: BillEmailData): Omit<EmailMessage, "to"> {
  const first = b.guestName.trim().split(/\s+/)[0] || "there";
  return {
    subject: `Your bill ${b.reference} | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      `Thank you for staying with us, ${first}!`,
      `Here is your bill for ${b.stayName}, ${b.checkIn} to ${b.checkOut}.`,
      [...b.rows.map((r): Row => [r.label, r.cents < 0 ? `- ${usd(-r.cents)}` : usd(r.cents)]), ["Total paid at check-out", usd(b.dueCents)], ["Payment", b.paid]],
      `We hope to welcome you back to the tea garden soon.`,
    ),
  };
}
