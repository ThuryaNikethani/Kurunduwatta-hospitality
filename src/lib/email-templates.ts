// Email content for the villa team and for guests (server only).
import { site } from "./site";
import { formatPrice, type Quote } from "./pricing";
import type { EmailMessage } from "./email";
import type { PaymentOrder } from "./payments/types";

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Row = [label: string, value: string | number | null | undefined];

// Builds plain-text and simple HTML versions of the same message.
function compose(heading: string, intro: string, rows: Row[], footer = ""): Pick<EmailMessage, "text" | "html"> {
  const filled = rows.filter(([, v]) => v !== "" && v !== null && v !== undefined) as [string, string | number][];
  const text = [heading, "", intro, "", ...filled.map(([l, v]) => `${l}: ${v}`), footer ? `\n${footer}` : ""].join("\n");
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
  return {
    subject: `We received your booking request ${b.reference} | ${site.name}`,
    replyTo: site.bookingEmail,
    ...compose(
      `Thank you, ${b.guest.firstName}!`,
      "We have received your booking request. Our team will check availability and confirm by email. A 50% advance payment confirms your reservation; the balance is settled on arrival.",
      bookingRows(b),
      `Questions? Call or WhatsApp ${site.phone}, or reply to this email.`,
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
        ? "A guest submitted a review on the website. It is not published until you add it to the site."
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
  return [
    ["Booking reference", order.reference],
    ["Advance paid (50%)", usd(order.amountCents)],
    ["Booking total", usd(order.totalCents)],
    ["Balance due on arrival", usd(order.totalCents - order.amountCents)],
    ["Room / villa", order.stayName],
    ["Check-in", order.checkIn],
    ["Check-out", order.checkOut],
    ["Transaction ID", transactionId],
  ];
}

export function paymentToHotel(order: PaymentOrder, gateway: string, transactionId: string): Omit<EmailMessage, "to"> {
  return {
    subject: `Advance received for ${order.reference}: ${usd(order.amountCents)}`,
    replyTo: order.guestEmail,
    ...compose(
      "Advance payment received",
      `The 50% advance for booking ${order.reference} was paid online through the ${gateway}. Please confirm the reservation with the guest.`,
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
      "We have received your 50% advance payment. The remaining balance is settled on arrival.",
      paymentRows(order, transactionId),
      `Questions? Call or WhatsApp ${site.phone}, or reply to this email.`,
    ),
  };
}
