// Builds the downloadable payment receipt PDF (server only), in the guest's language.
// The standard PDF fonts only have Western European letters, so the receipt embeds Noto fonts
// (and Yaldevi for Sinhala) from assets/fonts/receipt: each PDF keeps only the letters it uses.
import "regenerator-runtime/runtime.js"; // @pdf-lib/fontkit's Sinhala, Tamil, Hindi and Arabic shaping needs it
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import fontkit, { type Font as FontFile } from "@pdf-lib/fontkit";
import bidiFactory from "bidi-js";
import { site } from "@/lib/site";
import { siteI18nFor, type SiteI18n } from "@/lib/i18n/site-dictionaries";
import type { SiteLanguage } from "@/lib/i18n/site";
import type { PaymentReceipt } from "./index";

const FOREST = rgb(0.075, 0.157, 0.106);
const MOSS = rgb(0.133, 0.263, 0.176);
const LEAF = rgb(0.71, 0.827, 0.263);
const AMBER = rgb(0.69, 0.396, 0.039);
const MUTED = rgb(0.357, 0.408, 0.361);
const MIST = rgb(0.906, 0.922, 0.847);
const LINE = rgb(0.82, 0.85, 0.78);

const usd = (cents: number) => `USD ${(cents / 100).toFixed(2)}`;

export async function buildReceiptPdf(receipt: PaymentReceipt, language?: unknown): Promise<Uint8Array> {
  const i = await siteI18nFor(language);
  // Western digits in Arabic too: the amounts and references on the receipt use them
  const locale = i.language === "ar" ? "ar-u-nu-latn" : i.locale;
  const day = (iso: string) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const dateTime = (iso: string) =>
    new Date(iso).toLocaleString(locale, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Colombo" });

  const { order } = receipt;
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(i.t("Payment receipt for {reference}", { reference: order.reference }));
  pdf.setAuthor(site.name);
  pdf.setLanguage(i.locale);
  const full = order.kind === "full";

  const page = pdf.addPage([595.28, 841.89]); // A4
  const W = page.getWidth();
  const M = 50;
  const ink = new Ink(pdf, page, i);

  const rule = (y: number) => page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: LINE });

  // Top colour band in the logo colours
  page.drawRectangle({ x: 0, y: 829, width: W, height: 13, color: MOSS });
  ink.rect(M, 829, 40, 13, { color: LEAF });

  // Logo
  const name = i.t(site.name);
  try {
    const logo = await pdf.embedPng(await readFile(path.join(process.cwd(), "public", "images", "logo.png")));
    const w = 130;
    const h = (logo.height / logo.width) * w;
    page.drawImage(logo, { x: ink.rtl ? W - M - w : M, y: 740, width: w, height: h });
  } catch {
    await ink.put(name, M, 770, { size: 16, bold: true });
  }

  // Title block
  await ink.put(i.t("PAYMENT RECEIPT"), W - M, 790, { size: 18, bold: true, align: "end" });
  await ink.put(i.t("Receipt no. {number}", { number: receipt.transactionId }), W - M, 770, { color: MUTED, align: "end" });
  await ink.put(i.t("Date: {date}", { date: dateTime(receipt.paidAt) }), W - M, 756, { color: MUTED, align: "end" });

  // Business details
  let y = 715;
  await ink.put(name, M, y, { size: 11, bold: true });
  await ink.put(i.t("Operated by Athukorala Group (Pvt) Ltd"), M, (y -= 15), { size: 9, color: MUTED });
  await ink.put(i.t(site.location), M, (y -= 13), { size: 9, color: MUTED });
  await ink.put(`${site.phone}  |  ${site.bookingEmail}`, M, (y -= 13), { size: 9, color: MUTED });

  // Billed to
  await ink.put(i.t("BILLED TO"), W / 2 + 20, 715, { size: 8, bold: true, color: AMBER });
  await ink.put(order.guestName, W / 2 + 20, 700, { size: 11, bold: true });
  await ink.put(order.guestEmail, W / 2 + 20, 685, { size: 9, color: MUTED });
  await ink.put(order.guestPhone, W / 2 + 20, 672, { size: 9, color: MUTED });

  // Test payment warning
  y = 640;
  if (receipt.test) {
    page.drawRectangle({ x: M, y: y - 8, width: W - 2 * M, height: 26, color: rgb(1, 0.95, 0.85), borderColor: AMBER, borderWidth: 0.8 });
    await ink.put(i.t("TEST PAYMENT - NOT A REAL TRANSACTION. No money was taken."), M + 12, y + 1, { bold: true, color: AMBER });
    y -= 40;
  }

  // Booking details
  await ink.put(i.t("BOOKING"), M, y, { size: 8, bold: true, color: AMBER });
  y -= 10;
  rule(y);
  const rows: [string, string][] = [
    [i.t("Booking reference"), order.reference],
    [i.t("Room / villa"), i.t(order.stayName)],
    [i.t("Check-in"), day(order.checkIn)],
    [i.t("Check-out"), day(order.checkOut)],
  ];
  for (const [label, value] of rows) {
    y -= 20;
    await ink.put(label, M, y, { color: MUTED });
    await ink.put(value, W - M, y, { align: "end" });
  }
  y -= 12;
  rule(y);

  // Payment summary
  y -= 34;
  await ink.put(i.t("PAYMENT"), M, y, { size: 8, bold: true, color: AMBER });
  y -= 10;
  rule(y);
  const payRows: [string, string][] = [
    [i.t("Booking total"), usd(order.totalCents)],
    [i.t("Payment method"), i.t("Card (online) - {gateway}", { gateway: receipt.gateway })],
    [i.t("Transaction ID"), receipt.transactionId],
  ];
  for (const [label, value] of payRows) {
    y -= 20;
    await ink.put(label, M, y, { color: MUTED });
    await ink.put(value, W - M, y, { align: "end" });
  }

  // Advance paid highlight
  y -= 34;
  page.drawRectangle({ x: M, y: y - 14, width: W - 2 * M, height: 34, color: MIST });
  await ink.put(full ? i.t("Paid") : i.t("Advance paid (50%)"), M + 12, y, { size: 12, bold: true });
  await ink.put(usd(order.amountCents), W - M - 12, y, { size: 14, bold: true, align: "end" });
  y -= 34;
  await ink.put(full ? i.t("Still to pay") : i.t("Balance due on arrival"), M, y, { color: MUTED });
  await ink.put(full ? usd(0) : usd(order.totalCents - order.amountCents), W - M, y, { align: "end" });
  y -= 12;
  rule(y);

  // PAID stamp, at the end of the line
  const stamp = receipt.test ? i.t("PAID (TEST)") : i.t("PAID");
  const sw = (await ink.width(stamp, 16, true)) + 24;
  ink.rect(W - M - sw, y - 46, sw, 28, { borderColor: LEAF, borderWidth: 2, color: rgb(0.95, 0.98, 0.88) });
  await ink.put(stamp, W - M - 12, y - 37, { size: 16, bold: true, color: MOSS, align: "end" });

  // Notes
  y -= 80;
  await ink.put(i.t("Notes"), M, y, { bold: true });
  const notes = [
    ...(full
      ? [i.t("Your stay is paid in full.")]
      : [
          i.t("A 50% advance payment confirms the reservation. The remaining balance is settled on arrival / check-in."),
          i.t("Once a booking is confirmed, it cannot be cancelled. Advance payments are subject to the property's booking terms."),
        ]),
    i.t("Check-in from {checkIn}. Check-out at {checkOut}.", { checkIn: i.t(site.checkIn), checkOut: i.t(site.checkOut) }),
  ];
  for (const note of notes) {
    y = await ink.wrap(note, M, y - 15, W - 2 * M, { size: 9, color: MUTED });
  }

  // Footer
  rule(70);
  await ink.put(i.t("Thank you for choosing Kurunduwatta Villa & Cottages."), M, 52, { size: 9, bold: true, color: MOSS });
  await ink.put(i.t("This receipt was generated electronically and is valid without a signature."), M, 39, { size: 8, color: MUTED });

  return pdf.save();
}

// ---------------------------------------------------------------------------------------------
// Fonts: one per writing system. Each letter is drawn with the first font that has it: Noto Sans
// (Latin, Cyrillic, punctuation), then the receipt language's own font, then the others (so a
// Chinese guest name on an English receipt still shows).

type Family = "latin" | "sinhala" | "tamil" | "devanagari" | "arabic" | "sc" | "jp";

const FILES: Record<Family, string> = {
  latin: "NotoSans",
  sinhala: "Yaldevi",
  tamil: "NotoSansTamil",
  devanagari: "NotoSansDevanagari",
  arabic: "NotoSansArabic",
  sc: "NotoSansSC",
  jp: "NotoSansJP",
};

const OWN_FAMILY: Partial<Record<SiteLanguage, Family>> = { si: "sinhala", ta: "tamil", hi: "devanagari", ar: "arabic", zh: "sc", ja: "jp" };
const FALLBACKS: Family[] = ["sinhala", "tamil", "devanagari", "arabic", "sc", "jp"];

const FONT_DIR = path.join(process.cwd(), "assets", "fonts", "receipt");
const fontBytes = new Map<string, Promise<Buffer>>();
const fontFiles = new Map<string, Promise<FontFile>>();
const bytesOf = (file: string) => {
  if (!fontBytes.has(file)) fontBytes.set(file, readFile(path.join(FONT_DIR, `${file}.ttf`)));
  return fontBytes.get(file)!;
};
// The parsed font, kept between receipts: used to check which letters a font has
const coverage = (family: Family) => {
  const file = `${FILES[family]}-Regular`;
  if (!fontFiles.has(file)) fontFiles.set(file, bytesOf(file).then((b) => fontkit.create(b)));
  return fontFiles.get(file)!;
};

// fontkit's shaper splits the Sinhala vowel signs ේ and ෝ into ෙ + ් (and ෙ + ා + ්) and then
// fails, because its syllable rules do not allow a ් after a vowel sign. Hand it the split
// that HarfBuzz uses instead: ෙ, then the font's own glyph for the right-hand part of the
// sign, sorted as a right-side vowel sign (ා). The original letter rides along after it so
// copying text out of the PDF gives ් again, not ා.
const KOMBUVA = 0xdd9;
const AELA_PILLA = 0xdcf;
const AL_LAKUNA = 0xdca;
const SPLIT_SIGNS: Record<number, number[]> = { 0xdda: [AL_LAKUNA], 0xddd: [AELA_PILLA, AL_LAKUNA] };
type ShapedGlyph = { id: number; codePoints: number[] };
type Shaper = { glyphForCodePoint(code: number): ShapedGlyph; layout(text: unknown, ...rest: unknown[]): { glyphs: ShapedGlyph[] } };

function splitSinhalaVowels(pdfFont: PDFFont): PDFFont {
  const font = (pdfFont as unknown as { embedder: { font: Shaper } }).embedder.font;
  const layout = font.layout.bind(font);
  font.layout = (text, ...rest) => {
    if (typeof text !== "string" || !/[ේෝ]/.test(text)) return layout(text, ...rest);
    const glyphs: ShapedGlyph[] = [];
    for (const char of text) {
      const code = char.codePointAt(0)!;
      const glyph = font.glyphForCodePoint(code);
      if (!SPLIT_SIGNS[code]) {
        glyphs.push(glyph);
        continue;
      }
      glyphs.push(font.glyphForCodePoint(KOMBUVA));
      glyphs.push(Object.assign(Object.create(Object.getPrototypeOf(glyph)), glyph, { codePoints: [AELA_PILLA, code] }));
    }
    const run = layout(glyphs, ...rest);
    for (const glyph of run.glyphs) {
      const at = glyph.codePoints.findIndex((c, n) => c === AELA_PILLA && SPLIT_SIGNS[glyph.codePoints[n + 1]]);
      if (at >= 0) glyph.codePoints.splice(at, 2, ...SPLIT_SIGNS[glyph.codePoints[at + 1]]);
    }
    return run;
  };
  return pdfFont;
}

const bidi = bidiFactory();
const JOINER = /[‌‍\p{M}]/u; // joiners and combining marks stay with the letter before them
const RTL_CHAR = /[֐-ࣿיִ-﷿ﹰ-ﻼ]/;

type Piece = { text: string; font: PDFFont };
type Style = { size?: number; bold?: boolean; color?: RGB; align?: "start" | "end" };

// Draws text in the receipt's language: the right fonts, right-to-left for Arabic, and the
// whole layout mirrored when the language reads right to left. x is given as for a
// left-to-right page; "start" is the left edge in English and the right edge in Arabic.
class Ink {
  readonly rtl: boolean;
  private pdf: PDFDocument;
  private page: PDFPage;
  private order: Family[];
  private embedded = new Map<string, Promise<PDFFont>>();

  constructor(pdf: PDFDocument, page: PDFPage, i: SiteI18n) {
    this.pdf = pdf;
    this.page = page;
    this.rtl = i.dir === "rtl";
    const own = OWN_FAMILY[i.language];
    this.order = ["latin", ...(own ? [own] : []), ...FALLBACKS.filter((f) => f !== own)];
  }

  private font(family: Family, bold: boolean) {
    const file = `${FILES[family]}-${bold ? "Bold" : "Regular"}`;
    if (!this.embedded.has(file)) {
      const embed = bytesOf(file).then((b) => this.pdf.embedFont(b, { subset: true }));
      this.embedded.set(file, family === "sinhala" ? embed.then(splitSinhalaVowels) : embed);
    }
    return this.embedded.get(file)!;
  }

  private async familyFor(char: string): Promise<Family> {
    const code = char.codePointAt(0)!;
    for (const family of this.order) if ((await coverage(family)).hasGlyphForCodePoint(code)) return family;
    return "latin";
  }

  // The text split into pieces of one font, in the order they are drawn (left to right)
  private async pieces(text: string, bold: boolean): Promise<Piece[]> {
    const chars = Array.from(text);
    const runs: { text: string; family: Family; level: number }[] = [];
    // A line with no right-to-left letters (a phone number, an e-mail, an address) reads left to
    // right even on an Arabic receipt; it is only aligned to the right
    const levels = RTL_CHAR.test(text) ? bidi.getEmbeddingLevels(text, this.rtl ? "rtl" : "ltr").levels : null;
    let index = 0; // UTF-16 index, for the bidi levels
    for (const char of chars) {
      const level = levels ? levels[index] : 0;
      const last = runs[runs.length - 1];
      const family = last && JOINER.test(char) ? last.family : await this.familyFor(char);
      if (last && last.family === family && last.level === level) last.text += char;
      else runs.push({ text: char, family, level });
      index += char.length;
    }

    if (levels) {
      // Unicode bidi rule L2: from the highest level down, reverse each stretch at that level or above
      const max = Math.max(...runs.map((r) => r.level));
      const lowestOdd = Math.min(...runs.map((r) => r.level).filter((l) => l % 2 === 1), max + 1);
      for (let level = max; level >= lowestOdd; level--) {
        for (let start = 0; start < runs.length; start++) {
          if (runs[start].level < level) continue;
          let end = start;
          while (end + 1 < runs.length && runs[end + 1].level >= level) end++;
          runs.splice(start, end - start + 1, ...runs.slice(start, end + 1).reverse());
          start = end;
        }
      }
      // Right-to-left letters: the Arabic font lays them out right to left itself;
      // punctuation and spaces in a right-to-left stretch are reversed (and brackets mirrored) here
      for (const run of runs) {
        if (run.level % 2 === 1 && run.family !== "arabic") {
          run.text = Array.from(run.text)
            .reverse()
            .map((c) => bidi.getMirroredCharacter(c) ?? c)
            .join("");
        }
      }
    }

    return Promise.all(runs.map(async (r) => ({ text: r.text, font: await this.font(r.family, bold) })));
  }

  async width(text: string, size = 10, bold = false) {
    const pieces = await this.pieces(text, bold);
    return pieces.reduce((sum, p) => sum + p.font.widthOfTextAtSize(p.text, size), 0);
  }

  async put(text: string, x: number, y: number, { size = 10, bold = false, color = FOREST, align = "start" }: Style = {}) {
    if (!text) return;
    const pieces = await this.pieces(text, bold);
    const width = pieces.reduce((sum, p) => sum + p.font.widthOfTextAtSize(p.text, size), 0);
    const at = this.rtl ? this.page.getWidth() - x : x;
    const leftAligned = (align === "start") !== this.rtl;
    let cursor = leftAligned ? at : at - width;
    for (const p of pieces) {
      this.page.drawText(p.text, { x: cursor, y, size, font: p.font, color });
      cursor += p.font.widthOfTextAtSize(p.text, size);
    }
  }

  // A rectangle given as for a left-to-right page
  rect(x: number, y: number, width: number, height: number, options: { color?: RGB; borderColor?: RGB; borderWidth?: number }) {
    const left = this.rtl ? this.page.getWidth() - x - width : x;
    this.page.drawRectangle({ x: left, y, width, height, ...options });
  }

  // Text wrapped to a width, from the start edge; returns the y of the last line.
  // Chinese and Japanese break between any two characters, other languages between words.
  async wrap(value: string, x: number, y: number, width: number, style: Style) {
    const size = style.size ?? 10;
    const tokens = value.match(/[　-鿿＀-￯]|[^\s　-鿿＀-￯]+|\s+/g) ?? [];
    let line = "";
    for (const token of tokens) {
      const next = line + token;
      if (line.trim() && (await this.width(next.trimEnd(), size, style.bold)) > width) {
        await this.put(line.trimEnd(), x, y, style);
        y -= size + 4;
        line = token.trimStart();
      } else {
        line = next;
      }
    }
    if (line.trim()) await this.put(line.trimEnd(), x, y, style);
    return y;
  }
}
