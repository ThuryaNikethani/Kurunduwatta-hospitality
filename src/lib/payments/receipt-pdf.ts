// Builds the downloadable payment receipt PDF (server only).
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import { site } from "@/lib/site";
import type { PaymentReceipt } from "./index";

const FOREST = rgb(0.075, 0.157, 0.106);
const MOSS = rgb(0.133, 0.263, 0.176);
const LEAF = rgb(0.71, 0.827, 0.263);
const AMBER = rgb(0.69, 0.396, 0.039);
const MUTED = rgb(0.357, 0.408, 0.361);
const MIST = rgb(0.906, 0.922, 0.847);
const LINE = rgb(0.82, 0.85, 0.78);

const usd = (cents: number) => `USD ${(cents / 100).toFixed(2)}`;
const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Colombo" });

export async function buildReceiptPdf(receipt: PaymentReceipt): Promise<Uint8Array> {
  const { order } = receipt;
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Payment receipt ${order.reference}`);
  pdf.setAuthor(site.name);
  const full = order.kind === "full";
  pdf.setSubject(full ? "Payment receipt" : "Advance payment receipt");

  const page = pdf.addPage([595.28, 841.89]); // A4
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = page.getWidth();
  const M = 50;

  const text = (t: string, x: number, y: number, size = 10, font: PDFFont = regular, color: RGB = FOREST) =>
    page.drawText(t, { x, y, size, font, color });
  const right = (t: string, x: number, y: number, size = 10, font: PDFFont = regular, color: RGB = FOREST) =>
    page.drawText(t, { x: x - font.widthOfTextAtSize(t, size), y, size, font, color });
  const rule = (y: number) => page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: LINE });

  // Top colour band in the logo colours
  page.drawRectangle({ x: 0, y: 829, width: W, height: 13, color: MOSS });
  page.drawRectangle({ x: M, y: 829, width: 40, height: 13, color: LEAF });

  // Logo
  try {
    const logo = await pdf.embedPng(await readFile(path.join(process.cwd(), "public", "images", "logo.png")));
    const w = 130;
    page.drawImage(logo, { x: M, y: 740, width: w, height: (logo.height / logo.width) * w });
  } catch {
    text(site.name, M, 770, 16, bold);
  }

  // Title block
  right("PAYMENT RECEIPT", W - M, 790, 18, bold);
  right(`Receipt no. ${receipt.transactionId}`, W - M, 770, 10, regular, MUTED);
  right(`Date: ${dateTime(receipt.paidAt)}`, W - M, 756, 10, regular, MUTED);

  // Business details
  let y = 715;
  text(site.name, M, y, 11, bold);
  text("Operated by Athukorala Group (Pvt) Ltd", M, (y -= 15), 9, regular, MUTED);
  text(site.location, M, (y -= 13), 9, regular, MUTED);
  text(`${site.phone}  |  ${site.bookingEmail}`, M, (y -= 13), 9, regular, MUTED);

  // Billed to
  text("BILLED TO", W / 2 + 20, 715, 8, bold, AMBER);
  text(order.guestName, W / 2 + 20, 700, 11, bold);
  text(order.guestEmail, W / 2 + 20, 685, 9, regular, MUTED);
  text(order.guestPhone, W / 2 + 20, 672, 9, regular, MUTED);

  // Test payment warning
  y = 640;
  if (receipt.test) {
    page.drawRectangle({ x: M, y: y - 8, width: W - 2 * M, height: 26, color: rgb(1, 0.95, 0.85), borderColor: AMBER, borderWidth: 0.8 });
    text("TEST PAYMENT - NOT A REAL TRANSACTION. No money was taken.", M + 12, y + 1, 10, bold, AMBER);
    y -= 40;
  }

  // Booking details
  text("BOOKING", M, y, 8, bold, AMBER);
  y -= 10;
  rule(y);
  const rows: [string, string][] = [
    ["Booking reference", order.reference],
    ["Room / villa", order.stayName],
    ["Check-in", day(order.checkIn)],
    ["Check-out", day(order.checkOut)],
  ];
  for (const [label, value] of rows) {
    y -= 20;
    text(label, M, y, 10, regular, MUTED);
    right(value, W - M, y, 10);
  }
  y -= 12;
  rule(y);

  // Payment summary
  y -= 34;
  text("PAYMENT", M, y, 8, bold, AMBER);
  y -= 10;
  rule(y);
  const payRows: [string, string][] = [
    ["Booking total", usd(order.totalCents)],
    ["Payment method", `Card (online) - ${receipt.gateway}`],
    ["Transaction ID", receipt.transactionId],
  ];
  for (const [label, value] of payRows) {
    y -= 20;
    text(label, M, y, 10, regular, MUTED);
    right(value, W - M, y, 10);
  }

  // Advance paid highlight
  y -= 34;
  page.drawRectangle({ x: M, y: y - 14, width: W - 2 * M, height: 34, color: MIST });
  text(full ? "Paid" : "Advance paid (50%)", M + 12, y, 12, bold);
  right(usd(order.amountCents), W - M - 12, y, 14, bold);
  y -= 34;
  text(full ? "Still to pay" : "Balance due on arrival", M, y, 10, regular, MUTED);
  right(full ? usd(0) : usd(order.totalCents - order.amountCents), W - M, y, 10);
  y -= 12;
  rule(y);

  // PAID stamp
  const stamp = receipt.test ? "PAID (TEST)" : "PAID";
  const sw = bold.widthOfTextAtSize(stamp, 16) + 24;
  page.drawRectangle({ x: W - M - sw, y: y - 46, width: sw, height: 28, borderColor: LEAF, borderWidth: 2, color: rgb(0.95, 0.98, 0.88) });
  text(stamp, W - M - sw + 12, y - 37, 16, bold, MOSS);

  // Notes
  y -= 80;
  text("Notes", M, y, 10, bold);
  const notes = [
    ...(full
      ? ["Your stay is paid in full."]
      : [
          "A 50% advance payment confirms the reservation. The remaining balance is settled on arrival / check-in.",
          "Once a booking is confirmed, it cannot be cancelled. Advance payments are subject to the property's booking terms.",
        ]),
    `Check-in from ${site.checkIn}. Check-out at ${site.checkOut}.`,
  ];
  for (const note of notes) {
    y = wrap(page, note, M, y - 15, W - 2 * M, regular, 9, MUTED);
  }

  // Footer
  rule(70);
  text("Thank you for choosing Kurunduwatta Villa & Cottages.", M, 52, 9, bold, MOSS);
  text("This receipt was generated electronically and is valid without a signature.", M, 39, 8, regular, MUTED);

  return pdf.save();
}

// Draws text wrapped to a width; returns the y of the last line.
function wrap(page: PDFPage, value: string, x: number, y: number, width: number, font: PDFFont, size: number, color: RGB) {
  let line = "";
  for (const word of value.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width && line) {
      page.drawText(line, { x, y, size, font, color });
      y -= size + 4;
      line = word;
    } else {
      line = next;
    }
  }
  if (line) page.drawText(line, { x, y, size, font, color });
  return y;
}
