// Emails to the villa team (server only). They go to shared inboxes that every staff member
// reads, so each one is written in Sinhala first and then in English, with the admin
// screens' wording (src/lib/i18n/admin-si.ts). What a guest wrote stays as they wrote it.
// The password reset email goes to one staff member, in the admin language they use.
// Run node scripts/check-translations.mjs after changing the text here.
import { site } from "./site";
import { formatPrice, mealPlanLabels } from "./pricing";
import type { EmailMessage } from "./email";
import type { PaymentOrder } from "./payments/types";
import { adminLocale, adminMessageT, adminT, type AdminLanguage } from "./i18n/admin";
import { itemName } from "./i18n/pos-names";
import { compose, composeEach, day, type Block, type Row, type Voice } from "./email-compose";
import type { BookingEmailData, EnquiryEmailData, OrderEmailData, ReviewEmailData } from "./email-templates";

type TeamVoice = Voice & { messageT: (message: string) => string };

const voice = (language: AdminLanguage): TeamVoice => ({
  language,
  dir: "ltr",
  locale: adminLocale(language),
  t: adminT(language),
  messageT: adminMessageT(language),
});

type TeamEmail = Block & { subject: string };
type TeamMessage = Pick<EmailMessage, "subject" | "text" | "html">;

// Sinhala, then English
function forTeam(write: (i: TeamVoice) => TeamEmail): TeamMessage {
  const parts = (["si", "en"] as const).map((language) => {
    const i = voice(language);
    return [i, write(i)] as const;
  });
  return {
    subject: parts.map(([, email]) => email.subject).join(" | "),
    ...composeEach(parts.map(([i, email]) => [i, email])),
  };
}

const usd = (cents: number) => `USD ${(cents / 100).toFixed(2)}`;

const guestCount = (adults: number, children: number, { t }: TeamVoice) =>
  children ? t("{adults} adult(s), {children} child(ren)", { adults, children }) : t("{adults} adult(s)", { adults });

// ---------- Bookings ----------

export function bookingToHotel(b: BookingEmailData): Omit<EmailMessage, "to"> {
  const g = b.guest;
  return {
    replyTo: g.email,
    ...forTeam((i) => {
      const { t, messageT } = i;
      const stay = messageT(b.stayName);
      return {
        subject: t("New booking request {reference}: {stay}, {date}", { reference: b.reference, stay, date: day(b.checkIn, i) }),
        heading: t("New booking request"),
        intro: t("A guest has sent a booking request through the website. Please confirm availability and send payment details."),
        rows: [
          [t("Reference"), b.reference],
          [t("Room / villa"), stay],
          [t("Check-in"), day(b.checkIn, i)],
          [t("Check-out"), day(b.checkOut, i)],
          [t("Nights"), b.quote.nights],
          [t("Guests"), guestCount(b.adults, b.children, i)],
          [t("Meal plan"), t(mealPlanLabels[b.quote.mealPlan])],
          [t("Offer"), b.offer && messageT(b.offer)],
          [t("Extras"), b.extras.map(messageT).join(", ")],
          [t("Experiences"), b.experiences.join(", ")],
          [t("Estimated total"), t("{total} (incl. service charge {charge})", { total: formatPrice(b.quote.total), charge: formatPrice(b.quote.serviceCharge) })],
          [t("Payment (50% advance)"), t(g.payment === "deposit" ? "Card" : "Bank transfer")],
          [t("Guest"), `${g.firstName} ${g.lastName}`],
          [t("Email"), g.email],
          [t("Phone / WhatsApp"), g.phone],
          [t("Country"), g.country],
          [t("Arrival time"), g.arrivalTime],
          [t("Special requests"), g.requests],
        ],
      };
    }),
  };
}

// ---------- Enquiries ----------

export function enquiryToHotel(e: EnquiryEmailData): Omit<EmailMessage, "to"> {
  return {
    replyTo: e.email,
    ...forTeam(({ t }) => ({
      subject: t("New enquiry from {name}", { name: e.name }),
      heading: t("New website enquiry"),
      intro: t("A guest has sent an enquiry through the contact form. Reply to this email to answer them."),
      rows: [
        [t("Name"), e.name],
        [t("Email"), e.email],
        [t("Phone"), e.phone],
        [t("Arrival"), e.arrival],
        [t("Guests"), e.guests],
        [t("Message"), e.message],
      ],
    })),
  };
}

// ---------- Staff ----------

// To one staff member, in the admin language their browser is set to
export function passwordResetToStaff(name: string, url: string, language: AdminLanguage = "en"): Omit<EmailMessage, "to"> {
  const i = voice(language);
  const { t } = i;
  return {
    subject: `${t("Reset your admin password")} | ${site.name}`,
    ...compose(
      {
        heading: t("Hello {name},", { name }),
        intro: t("Someone asked to reset the password for your Kurunduwatta Villa admin account. If it was you, use the button below to choose a new password."),
        rows: [],
        footer: t("If you didn't ask for this, you can ignore this email - your password stays the same."),
        action: { label: t("Choose a new password"), url, note: t("This link works once and expires in 1 hour.") },
      },
      i,
    ),
  };
}

// ---------- Reviews & feedback ----------

export function reviewToHotel(r: ReviewEmailData): Omit<EmailMessage, "to"> {
  const isReview = r.kind === "review";
  return {
    replyTo: r.email,
    ...forTeam(({ t, messageT }) => ({
      subject: isReview
        ? t("New review to approve: {rating}★ from {name}", { rating: r.rating, name: r.name })
        : t("Private feedback: {rating}★ from {name}", { rating: r.rating, name: r.name }),
      heading: isReview ? t("New public review (waiting for approval)") : t("New private feedback"),
      intro: isReview
        ? t("A guest submitted a review on the website. It is not published until you approve it in the admin panel (Admin → Reviews).")
        : t("A guest sent private feedback. It is only for the villa team and is not published."),
      rows: [
        [t("Rating"), `${r.rating} / 5`],
        [t("Title"), r.title],
        [isReview ? t("Review") : t("Feedback"), r.text],
        [t("Name"), r.name],
        [t("Email"), r.email],
        [t("From"), r.origin],
        [t("Stayed"), r.stayedOn],
        [t("Trip type"), r.tripType && messageT(r.tripType)],
        [t("Room / villa"), r.stayName && messageT(r.stayName)],
        [t("Booking reference"), r.bookingReference],
      ],
    })),
  };
}

// ---------- Payments ----------

export function paymentToHotel(order: PaymentOrder, gateway: string, transactionId: string): Omit<EmailMessage, "to"> {
  const full = order.kind === "full";
  return {
    replyTo: order.guestEmail,
    ...forTeam((i) => {
      const { t, messageT } = i;
      const amount = usd(order.amountCents);
      return {
        subject: full
          ? t("Payment received for {reference}: {amount}", { reference: order.reference, amount })
          : t("Advance received for {reference}: {amount}", { reference: order.reference, amount }),
        heading: full ? t("Walk-in payment received") : t("Advance payment received"),
        intro: full
          ? t("Walk-in guest {name} paid booking {reference} in full online through {gateway}.", { name: order.guestName, reference: order.reference, gateway: messageT(gateway) })
          : t("The 50% advance for booking {reference} was paid online through {gateway}. Please confirm the reservation with the guest.", {
              reference: order.reference,
              gateway: messageT(gateway),
            }),
        rows: [
          [t("Booking reference"), order.reference],
          full ? [t("Paid now"), amount] : [t("Advance paid (50%)"), amount],
          [t("Booking total"), usd(order.totalCents)],
          full ? [t("Still to pay"), t("Nothing - paid in full")] : [t("Balance due on arrival"), usd(order.totalCents - order.amountCents)],
          [t("Room / villa"), messageT(order.stayName)],
          [t("Check-in"), day(order.checkIn, i)],
          [t("Check-out"), day(order.checkOut, i)],
          [t("Transaction ID"), transactionId],
          [t("Guest"), order.guestName],
          [t("Email"), order.guestEmail],
          [t("Phone"), order.guestPhone],
        ],
      };
    }),
  };
}

// ---------- Guest orders (POS) ----------

// A guest ordered with their QR code
export function newOrderToHotel(o: OrderEmailData & { boardUrl: string }): Omit<EmailMessage, "to"> {
  return forTeam(({ t, messageT }) => {
    const stay = messageT(o.stayName);
    const lines: Row[] = o.lines.map((l) => [
      `${l.qty} ×`,
      `${itemName(l.name, t)}${l.unit ? ` (${t(`per ${l.unit}`)})` : ""}${l.request && !l.priced ? ` (${t("not on the menu")}) - ${t("price to be set")}` : ` - ${usd(l.unitCents * l.qty)}`}`,
    ]);
    return {
      subject: t("New order #{n} - {stay} ({name})", { n: o.orderId, stay, name: o.guestName }),
      heading: t("New order from {stay}", { stay }),
      intro: t("{name} ({reference}) ordered from their room. Accept it to add it to their bill.", { name: o.guestName, reference: o.reference }),
      rows: [...lines, [t("Total"), usd(o.totalCents)], [t("Note"), o.note]],
      action: { label: t("Open the orders screen"), url: o.boardUrl },
    };
  });
}
