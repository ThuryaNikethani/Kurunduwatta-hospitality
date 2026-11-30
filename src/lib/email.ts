// Email sending for bookings, enquiries, feedback and reviews (server only).
//
// Uses whichever provider is configured in the environment:
//   1. Resend   - RESEND_API_KEY
//   2. SMTP     - SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS (your own mailbox)
// With neither set (e.g. local development) emails are printed to the server log.
import nodemailer from "nodemailer";
import { site } from "./site";

export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
  attachments?: { filename: string; content: Uint8Array; contentType: string }[];
};

export type EmailResult = { sent: boolean; provider: "resend" | "smtp" | "log" };

const from = () => process.env.EMAIL_FROM || `${site.name} <${site.bookingEmail}>`;

// Where messages for the villa team go
export const inbox = {
  bookings: () => process.env.BOOKING_EMAIL_TO || site.bookingEmail,
  enquiries: () => process.env.ENQUIRY_EMAIL_TO || site.bookingEmail,
  feedback: () => process.env.FEEDBACK_EMAIL_TO || site.email,
  // New guest orders from their room bill QR code (falls back to the bookings inbox)
  orders: () => process.env.ORDERS_EMAIL_TO || process.env.BOOKING_EMAIL_TO || site.bookingEmail,
};

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY || process.env.SMTP_HOST);
}

export async function sendEmail(message: EmailMessage): Promise<EmailResult> {
  if (process.env.RESEND_API_KEY) return sendWithResend(message);
  if (process.env.SMTP_HOST) return sendWithSmtp(message);

  const files = message.attachments?.map((a) => `${a.filename} (${a.content.byteLength} bytes)`).join(", ");
  console.info(
    `[email not configured] To: ${message.to} | Subject: ${message.subject}${files ? ` | Attachments: ${files}` : ""}\n${message.text}`,
  );
  return { sent: false, provider: "log" };
}

async function sendWithResend(message: EmailMessage): Promise<EmailResult> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: from(),
      to: [message.to],
      subject: message.subject,
      text: message.text,
      html: message.html,
      reply_to: message.replyTo,
      attachments: message.attachments?.map((a) => ({
        filename: a.filename,
        content: Buffer.from(a.content).toString("base64"),
        content_type: a.contentType,
      })),
    }),
  });
  if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text()}`);
  return { sent: true, provider: "resend" };
}

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

async function sendWithSmtp(message: EmailMessage): Promise<EmailResult> {
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: (process.env.SMTP_SECURE ?? "true") === "true", // true for port 465, false for 587
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  const { attachments, ...rest } = message;
  await transporter.sendMail({
    from: from(),
    ...rest,
    attachments: attachments?.map((a) => ({ filename: a.filename, content: Buffer.from(a.content), contentType: a.contentType })),
  });
  return { sent: true, provider: "smtp" };
}
