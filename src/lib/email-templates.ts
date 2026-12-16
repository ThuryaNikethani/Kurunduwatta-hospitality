// Email content for the villa team and for guests (server only).
// Guest emails are in the guest's website language (i); emails to the team are in English.
import { site } from "./site";
import { formatPrice, mealPlanLabels, type Quote } from "./pricing";
import type { EmailMessage } from "./email";
import type { PaymentOrder } from "./payments/types";
import { englishI18n, type SiteI18n } from "./i18n/site-dictionaries";
import { itemName } from "./i18n/pos-names";

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Row = [label: string, value: string | number | null | undefined];
type Action = { label: string; url: string; note?: string };

// Builds plain-text and simple HTML versions of the same message,
// with an optional button (e.g. "Pay your advance").
function compose(heading: string, intro: string, rows: Row[], footer = "", action?: Action, i: SiteI18n = englishI18n): Pick<EmailMessage, "text" | "html"> {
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
<div dir="${i.dir}" lang="${i.language}" style="font-family:Arial,sans-serif;color:#13281b;max-width:600px">
  <h2 style="color:#22432d">${escape(heading)}</h2>
  <p>${escape(intro)}</p>
  <table style="border-collapse:collapse;width:100%">
    ${filled
      .map(
        ([l, v]) =>
          `<tr><td style="padding:6px 12px 6px 0;padding-inline:0 12px;color:#5b685c;vertical-align:top;white-space:nowrap">${escape(l)}</td><td style="padding:6px 0;white-space:pre-wrap">${escape(String(v))}</td></tr>`,
      )
      .join("")}
  </table>
  ${
    action
      ? `<p style="margin-top:28px"><a href="${escape(action.url)}" style="display:inline-block;background:#FFA91A;color:#13281b;padding:14px 28px;text-decoration:none;font-weight:bold;letter-spacing:1px">${escape(action.label)}</a></p>${action.note ? `<p style="color:#5b685c;font-size:13px">${escape(action.note)}</p>` : ""}`
      : ""
  }
  ${footer ? `<p style="margin-top:24px;color:#5b685c">${escape(footer)}</p>` : ""}
  <p style="margin-top:24px;color:#5b685c">${escape(site.name)} · ${escape(i.t(site.location))} · <span dir="ltr">${escape(site.phone)}</span></p>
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

// "2 adult(s), 1 child(ren)"
const guestCount = (adults: number, children: number, { t }: SiteI18n) =>
  children ? t("{adults} adult(s), {children} child(ren)", { adults, children }) : t("{adults} adult(s)", { adults });

function bookingRows(b: BookingEmailData, i: SiteI18n = englishI18n): Row[] {
  const { t } = i;
  return [
    [t("Reference"), b.reference],
    [t("Room / villa"), b.stayName],
    [t("Check-in"), b.checkIn],
    [t("Check-out"), b.checkOut],
    [t("Nights"), b.quote.nights],
    [t("Guests"), guestCount(b.adults, b.children, i)],
    [t("Meal plan"), t(mealPlanLabels[b.quote.mealPlan])],
    [t("Offer"), b.offer],
    [t("Extras"), b.extras.join(", ")],
    [t("Experiences"), b.experiences.join(", ")],
    [t("Estimated total"), t("{total} (incl. service charge {charge})", { total: formatPrice(b.quote.total), charge: formatPrice(b.quote.serviceCharge) })],
    [t("Payment (50% advance)"), t(b.guest.payment === "deposit" ? "Card" : "Bank transfer")],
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

export function bookingToGuest(b: BookingEmailData, i: SiteI18n = englishI18n): Omit<EmailMessage, "to"> {
  const { t } = i;
  const card = b.guest.payment === "deposit";
  const advance = formatPrice(Math.round(b.quote.total * 50) / 100);
  return {
    subject: `${t("We received your booking request {reference}", { reference: b.reference })} | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      t("Thank you, {name}!", { name: b.guest.firstName }),
      t("We have received your booking request. Our team will check availability and confirm by email. A 50% advance payment confirms your reservation; the balance is settled on arrival."),
      bookingRows(b, i),
      t("Questions? Call or WhatsApp {phone}, or reply to this email.", { phone: site.phone }),
      b.payUrl
        ? {
            label: card ? t("Pay your {amount} advance", { amount: advance }) : t("Prefer to pay by card? Pay {amount} online", { amount: advance }),
            url: b.payUrl,
            note: t("This secure payment link is valid for 48 hours. If it has expired, contact us and we'll send a new one."),
          }
        : undefined,
      i,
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

export function enquiryToGuest(e: EnquiryEmailData, i: SiteI18n = englishI18n): Omit<EmailMessage, "to"> {
  const { t } = i;
  return {
    subject: `${t("We received your enquiry")} | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      t("Thank you, {name}!", { name: e.name }),
      t("We have received your enquiry and will get back to you soon."),
      [[t("Your message"), e.message]],
      t("For urgent questions, call or WhatsApp {phone}.", { phone: site.phone }),
      undefined,
      i,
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

function paymentRows(order: PaymentOrder, transactionId: string, { t, messageT }: SiteI18n = englishI18n): Row[] {
  const full = order.kind === "full";
  return [
    [t("Booking reference"), order.reference],
    full ? [t("Paid now"), usd(order.amountCents)] : [t("Advance paid (50%)"), usd(order.amountCents)],
    [t("Booking total"), usd(order.totalCents)],
    full ? [t("Still to pay"), t("Nothing - paid in full")] : [t("Balance due on arrival"), usd(order.totalCents - order.amountCents)],
    [t("Room / villa"), messageT(order.stayName)],
    [t("Check-in"), order.checkIn],
    [t("Check-out"), order.checkOut],
    [t("Transaction ID"), transactionId],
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

export function paymentReceiptToGuest(order: PaymentOrder, transactionId: string, i: SiteI18n = englishI18n): Omit<EmailMessage, "to"> {
  const { t } = i;
  return {
    subject: `${t("Payment receipt for {reference}", { reference: order.reference })} | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      t("Thank you, {name}!", { name: order.guestName.split(" ")[0] }),
      t(
        order.kind === "full"
          ? "We have received your payment. Your receipt is attached as a PDF."
          : "We have received your 50% advance payment. Your receipt is attached as a PDF. The remaining balance is settled on arrival.",
      ),
      paymentRows(order, transactionId, i),
      t("Questions? Call or WhatsApp {phone}, or reply to this email.", { phone: site.phone }),
      undefined,
      i,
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

export function bookingConfirmedToGuest(b: BookingStatusEmailData, i: SiteI18n = englishI18n): Omit<EmailMessage, "to"> {
  const { t, messageT } = i;
  const first = b.guestName.trim().split(/\s+/)[0];
  return {
    subject: `${t("Your booking {reference} is confirmed", { reference: b.reference })} | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      first ? t("Your booking is confirmed, {name}!", { name: first }) : t("Your booking is confirmed!"),
      t("We look forward to welcoming you to {name}. Here are your booking details.", { name: site.name }),
      [
        [t("Reference"), b.reference],
        [t("Room / villa"), messageT(b.stayName)],
        [t("Check-in"), t("{date}, from {time}", { date: b.checkIn, time: t(site.checkIn) })],
        [t("Check-out"), t("{date}, by {time}", { date: b.checkOut, time: t(site.checkOut) })],
        [t("Nights"), nightsOf(b.checkIn, b.checkOut)],
        [t("Guests"), guestCount(b.adults, b.children, i)],
        [t("Meal plan"), mealPlanLabels[b.mealPlan] ? t(mealPlanLabels[b.mealPlan]) : b.mealPlan],
        [t("Booking total"), usd(b.totalCents)],
        [
          t("50% advance"),
          b.advancePaid ? t("{amount} received, thank you", { amount: usd(b.advanceCents) }) : t("{amount} still to pay", { amount: usd(b.advanceCents) }),
        ],
        [t("Balance due on arrival"), usd(b.totalCents - b.advanceCents)],
        [t("Address"), t(site.location)],
        [t("Map"), site.googleReview],
        [t("Free for you"), t("A visit to the Athukorala Tea Factory with tea tasting. Ask at Reception.")],
      ],
      t("Questions or a change of plans? Call or WhatsApp {phone}, or reply to this email.", { phone: site.phone }),
      !b.advancePaid && b.payUrl
        ? {
            label: t("Pay your {amount} advance", { amount: usd(b.advanceCents) }),
            url: b.payUrl,
            note: t("Paying the advance secures your reservation. This secure link is valid for 48 hours."),
          }
        : undefined,
      i,
    ),
  };
}

// Sent when Reception books a walk-in guest (arrived without a booking). A walk-in pays the
// whole stay, so the payment line says what is paid and what is still due.
export function walkInConfirmedToGuest(
  b: BookingStatusEmailData & { amountDueCents: number; extras?: string[]; experiences?: string[] },
  i: SiteI18n = englishI18n,
): Omit<EmailMessage, "to"> {
  const { t, messageT } = i;
  const first = b.guestName.trim().split(/\s+/)[0];
  const paid = b.totalCents - b.amountDueCents;
  const payment =
    b.amountDueCents <= 0
      ? t("Paid in full, thank you")
      : paid > 0
        ? t("{paid} received, {due} still to pay", { paid: usd(paid), due: usd(b.amountDueCents) })
        : t("{amount} still to pay (by card below, or at Reception)", { amount: usd(b.amountDueCents) });
  return {
    subject: `${t("Your stay {reference} is confirmed", { reference: b.reference })} | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      first ? t("Welcome to {place}, {name}!", { place: site.name, name: first }) : t("Welcome to {place}!", { place: site.name }),
      t("Your room is booked and your stay is confirmed. Here are your booking details."),
      [
        [t("Reference"), b.reference],
        [t("Room / villa"), messageT(b.stayName)],
        [t("Check-in"), b.checkIn],
        [t("Check-out"), t("{date}, by {time}", { date: b.checkOut, time: t(site.checkOut) })],
        [t("Nights"), nightsOf(b.checkIn, b.checkOut)],
        [t("Guests"), guestCount(b.adults, b.children, i)],
        [t("Meal plan"), mealPlanLabels[b.mealPlan] ? t(mealPlanLabels[b.mealPlan]) : b.mealPlan],
        [t("Extras"), b.extras?.map(messageT).join(", ") ?? ""],
        [t("Activities"), b.experiences?.map(messageT).join(", ") ?? ""],
        [t("Total"), usd(b.totalCents)],
        [t("Payment"), payment],
        [t("Free for you"), t("A visit to the Athukorala Tea Factory with tea tasting. Ask at Reception.")],
      ],
      t("Need anything during your stay? Call or WhatsApp {phone}, or ask at Reception.", { phone: site.phone }),
      b.amountDueCents > 0 && b.payUrl
        ? {
            label: t("Pay {amount} by card", { amount: usd(b.amountDueCents) }),
            url: b.payUrl,
            note: t("This secure link is valid for 48 hours. You can also pay at Reception."),
          }
        : undefined,
      i,
    ),
  };
}

export function bookingCancelledToGuest(b: BookingStatusEmailData, i: SiteI18n = englishI18n): Omit<EmailMessage, "to"> {
  const { t, messageT } = i;
  const first = b.guestName.trim().split(/\s+/)[0] || t("guest");
  return {
    subject: `${t("Your booking {reference} has been cancelled", { reference: b.reference })} | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      t("Booking cancelled"),
      t("Dear {name}, your booking below has been cancelled. If you didn't expect this, or would like to choose other dates, please contact us and we'll be happy to help.", { name: first }),
      [
        [t("Reference"), b.reference],
        [t("Room / villa"), messageT(b.stayName)],
        [t("Check-in"), b.checkIn],
        [t("Check-out"), b.checkOut],
        [t("Advance paid"), b.advancePaid ? t("{amount} (our team will contact you about it)", { amount: usd(b.advanceCents) }) : t("None")],
      ],
      t("Call or WhatsApp {phone}, or reply to this email.", { phone: site.phone }),
      undefined,
      i,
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

const orderRows = (o: OrderEmailData, { t }: SiteI18n = englishI18n): Row[] =>
  o.lines.map((l) => [
    `${l.qty} ×`,
    `${itemName(l.name, t)}${l.unit ? ` (${t(`per ${l.unit}`)})` : ""}${l.request && !l.priced ? ` (${t("not on the menu")}) - ${t("price to be set")}` : ` - ${usd(l.unitCents * l.qty)}`}`,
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
export function orderAcceptedToGuest(o: OrderEmailData & { billCents: number; orderUrl?: string }, i: SiteI18n = englishI18n): Omit<EmailMessage, "to"> {
  const { t } = i;
  const first = o.guestName.trim().split(/\s+/)[0] || t("guest");
  return {
    subject: `${t("Your order #{n} is confirmed", { n: o.orderId })} | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      t("Order confirmed"),
      t("Dear {name}, we have your order and it has been added to your room bill. You pay the bill when you check out.", { name: first }),
      [...orderRows(o, i), [t("Order total"), usd(o.totalCents)], [t("Note"), o.note], [t("Your bill so far"), usd(o.billCents)]],
      t("Need anything else? Call or WhatsApp {phone}, or ask at Reception.", { phone: site.phone }),
      o.orderUrl ? { label: t("Order more or see your bill"), url: o.orderUrl } : undefined,
      i,
    ),
  };
}

// To the guest: their order couldn't be taken (not charged)
export function orderCancelledToGuest(o: OrderEmailData & { reason: string }, i: SiteI18n = englishI18n): Omit<EmailMessage, "to"> {
  const { t, messageT } = i;
  const first = o.guestName.trim().split(/\s+/)[0] || t("guest");
  return {
    subject: `${t("Your order #{n}", { n: o.orderId })} | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      t("Sorry, we couldn't take this order"),
      t("Dear {name}, your order below was cancelled and is not on your bill.", { name: first }),
      [...orderRows(o, i), [t("Reason"), messageT(o.reason)]],
      t("Please call or WhatsApp {phone}, or ask at Reception, and we'll help.", { phone: site.phone }),
      undefined,
      i,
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
export function billToGuest(b: BillEmailData, i: SiteI18n = englishI18n): Omit<EmailMessage, "to"> {
  const { t, messageT } = i;
  const first = b.guestName.trim().split(/\s+/)[0];
  return {
    subject: `${t("Your bill {reference}", { reference: b.reference })} | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      first ? t("Thank you for staying with us, {name}!", { name: first }) : t("Thank you for staying with us"),
      t("Here is your bill for {stay}, {from} to {to}.", { stay: messageT(b.stayName), from: b.checkIn, to: b.checkOut }),
      [
        ...b.rows.map((r): Row => [r.label, r.cents < 0 ? `- ${usd(-r.cents)}` : usd(r.cents)]),
        [t("Total paid at check-out"), usd(b.dueCents)],
        [t("Payment"), messageT(b.paid)],
      ],
      t("We hope to welcome you back to the tea garden soon."),
      undefined,
      i,
    ),
  };
}
