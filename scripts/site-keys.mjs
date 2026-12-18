// Lists the public website's wording for the translations (src/lib/i18n/site/<lang>.ts).
//   node --experimental-strip-types --no-warnings scripts/site-keys.mjs           check every dictionary
//   node --experimental-strip-types --no-warnings scripts/site-keys.mjs --json    print the keys as JSON
//
// Keys come from t("...") calls in the public pages and components, the text built in code
// (listed in `built` below) and the default website content in src/data/placeholder.ts.
// Each key is "ui" (needed in the browser: used in a file the browser loads) or "pages" (server only).
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rel = (f) => path.relative(root, f).replaceAll("\\", "/");

const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.tsx?$/.test(name)) files.push(full);
  }
};
walk(path.join(root, "src/app/[lang]"));
walk(path.join(root, "src/components"));
const libFiles = ["pricing.ts", "pos.ts", "i18n/pos-names.ts", "email-templates.ts", "cms.ts", "booking.ts", "folio-mail.ts", "types.ts", "payments/receipt-pdf.ts"];
for (const f of libFiles) files.push(path.join(root, "src/lib", f));

// Admin screens are translated by scripts/check-translations.mjs, except the parts guests see
const guestFiles = new Set([
  "src/components/admin/CheckInFormSheet.tsx",
  "src/components/pos/GuestOrder.tsx",
  "src/components/pos/GuestActivities.tsx",
  "src/components/pos/FolioDesk.tsx",
  "src/components/pos/QrShare.tsx",
]);
// Lib files whose wording is used in the browser
const browserLib = new Set(["src/lib/pricing.ts", "src/lib/pos.ts", "src/lib/i18n/pos-names.ts", "src/lib/booking.ts", "src/lib/types.ts"]);

// Every file the browser loads: the "use client" files and all they import, directly or through
// other files (such as the booking steps, which have no "use client" of their own)
const clientFiles = (() => {
  const all = [];
  const walkAll = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) walkAll(full);
      else if (/\.tsx?$/.test(name)) all.push(full);
    }
  };
  walkAll(path.join(root, "src"));
  const resolve = (from, spec) => {
    const base = spec.startsWith("@/") ? path.join(root, "src", spec.slice(2)) : spec.startsWith(".") ? path.resolve(path.dirname(from), spec) : null;
    if (!base) return null;
    for (const f of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")]) {
      try {
        if (statSync(f).isFile()) return f;
      } catch {}
    }
    return null;
  };
  const imports = (file) =>
    [...readFileSync(file, "utf8").matchAll(/(?:^|\n)\s*(?:import|export)\s+(?!type\b)[^;]*?from\s+["']([^"']+)["']/g)].map((m) => resolve(file, m[1])).filter(Boolean);
  const seen = new Set(all.filter((f) => /^\s*["']use client["']/.test(readFileSync(f, "utf8"))));
  const queue = [...seen];
  while (queue.length) for (const f of imports(queue.pop())) if (!seen.has(f)) seen.add(f), queue.push(f);
  return new Set([...seen].map(rel));
})();

const keys = new Map(); // key -> "ui" | "pages"
const add = (text, where) => {
  if (!text || !/\p{L}{2,}/u.test(text)) return;
  if (keys.get(text) !== "ui") keys.set(text, where);
};
const templates = [];
const unescape = (s) => s.replace(/\\(["'`\\])/g, "$1").replace(/\\n/g, "\n");

for (const file of files) {
  const r = rel(file);
  if ((r.startsWith("src/components/admin/") || r.startsWith("src/components/pos/")) && !guestFiles.has(r)) continue;
  const src = readFileSync(file, "utf8");
  const where = clientFiles.has(r) || browserLib.has(r) || guestFiles.has(r) ? "ui" : "pages";
  // In FolioDesk only the guest's sheets (g.t) are website wording; in CheckInFormSheet, f()
  const call =
    r === "src/components/pos/FolioDesk.tsx"
      ? /\bg\.t\(\s*(?:"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`)/g
      : r === "src/components/admin/CheckInFormSheet.tsx"
        ? /(?<![.\w])(?:t|f)\(\s*(?:"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`)/g
        : /(?<![\w])(?:t|tr|i\.t|g\.t|messageT|i\.messageT)\(\s*(?:"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`)/g;
  for (const m of src.matchAll(call)) {
    const text = unescape(m[1] ?? m[2]);
    if (m[2] !== undefined && text.includes("${")) {
      templates.push(`${r}:${src.slice(0, m.index).split("\n").length}  ${text}`);
      continue;
    }
    add(text, where);
  }
  // <Rich text="..." />
  for (const m of src.matchAll(/<Rich[^>]*?\btext=\{?"((?:[^"\\]|\\.)*)"/g)) add(unescape(m[1]), where);
  // t(a ? "x" : "y"): every quoted text in the first argument
  const expr = r === "src/components/pos/FolioDesk.tsx" ? /\bg\.t\((?=[^"`)])/g : /(?<![\w.])(?:t|tr|f|g\.t|i\.t)\((?=[^"`)])/g;
  for (const m of src.matchAll(expr)) {
    let depth = 0;
    let i = m.index + m[0].length;
    const start = i;
    for (; i < src.length; i++) {
      const c = src[i];
      if (c === '"' || c === "`") i = src.indexOf(c, i + 1);
      else if ("([{".includes(c)) depth++;
      else if (")]}".includes(c) && depth-- === 0) break;
      else if (c === "," && depth === 0) break;
    }
    // Class names and values (lower case, no spaces) are not wording
    for (const s of src.slice(start, i).matchAll(/"((?:[^"\\]|\\.)*)"/g)) if (/[A-Z {]/.test(s[1])) add(unescape(s[1]), where);
  }
  // Lists written inline and passed to t() one by one: ["Before 12:00 PM", ...].map(
  for (const m of src.matchAll(/\[((?:\s*"(?:[^"\\]|\\.)*",?)+)\s*\]\.map\(/g)) {
    for (const s of m[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)) add(unescape(s[1]), where);
  }
  if (r === "src/components/admin/CheckInFormSheet.tsx") {
    for (const m of src.matchAll(/\bdetail\("((?:[^"\\]|\\.)*)"/g)) add(unescape(m[1]), "ui");
    for (const m of src.matchAll(/\bdateTime\([^)]*?,\s*"((?:[^"\\]|\\.)*)"\)/g)) add(unescape(m[1]), "ui");
  }
}

// Named lists whose texts are shown through t(): [file, const name, the fields that are wording]
const lists = [
  ["src/lib/site.ts", "site", ["tagline", "location", "checkIn", "checkOut"], "ui"],
  ["src/lib/site.ts", "navigation", ["label"], "ui"],
  ["src/app/[lang]/about/page.tsx", "promises", ["title", "text"], "pages"],
  ["src/app/[lang]/privacy/page.tsx", "sections", null, "pages"],
  ["src/app/[lang]/terms/page.tsx", "policies", ["title", "text"], "pages"],
  ["src/components/sections/Highlights.tsx", "links", ["image"], "pages"],
  ["src/components/booking/StepIndicator.tsx", "steps", null, "ui"],
  ["src/components/layout/WhatsAppButton.tsx", "message", null, "ui"],
  ["src/components/reviews/ReviewForm.tsx", "kinds", ["title", "text"], "ui"],
  ["src/components/reviews/StarInput.tsx", "words", null, "ui"],
  ["src/components/sections/StayList.tsx", "types", ["label"], "ui"],
  ["src/components/booking/StepDetails.tsx", null, ["title", "text"], "ui"],
  ["src/lib/checkin-form.ts", "welcomeItems", ["label"], "ui"],
  ["src/lib/pricing.ts", "mealPlanLabels", null, "ui"],
  ["src/lib/pricing.ts", "mealPlanDetails", null, "ui"],
  ["src/lib/pos.ts", "statusLabels", null, "ui"],
  ["src/lib/reviews.ts", "categoryLabels", null, "ui"],
  ["src/lib/types.ts", "tripTypes", null, "ui"],
  ["src/lib/types.ts", "galleryCategories", null, "ui"],
];
for (const [file, name, fields, where] of lists) {
  const src = readFileSync(path.join(root, file), "utf8");
  let body = src;
  if (name) {
    const at = src.search(new RegExp(`const ${name}\\b[^=]*=`));
    if (at < 0) throw new Error(`${name} not found in ${file}`);
    // The value: up to the end of its brackets, or of its string
    const eq = src.indexOf("=", at) + 1;
    let i = eq;
    let depth = 0;
    for (; i < src.length; i++) {
      const c = src[i];
      if (c === '"' || c === "`") {
        i = src.indexOf(c, i + 1);
        if (depth === 0) break;
      } else if ("([{".includes(c)) depth++;
      else if (")]}".includes(c) && --depth === 0) break;
    }
    body = src.slice(eq, i + 1);
  }
  const re = fields ? new RegExp(`\\b(?:${fields.join("|")}): "((?:[^"\\\\]|\\\\.)*)"`, "g") : /"((?:[^"\\]|\\.)*)"/g;
  for (const m of body.matchAll(re)) add(unescape(m[1]), where);
}
add("All", "ui");
// FolioDesk: "Paid by {method}" uses the payment method in lower case
for (const k of ["cash", "card", "bank transfer"]) add(k, "ui");

// Text built in code: units, categories, labels and plurals (see pricing.ts, pos-catalog.ts, ...)
const built = {
  ui: [
    // count(t, n, word) in pricing.ts and the units in pos-catalog.ts / experiences
    ...["night", "kayak", "boat", "ride", "bike"].flatMap((w) => [`{n} ${w}`, `{n} ${w}s`]),
    ...["person", "kayak", "boat", "ride", "bike", "person / day", "person / meal"].map((u) => `per ${u}`),
    ...["person", "kayak", "boat", "ride", "bike"].map((u) => `From {price} per ${u}`),
    ...["kayak", "boat", "ride", "bike"].flatMap((u) => [`How many ${u}s?`, `Number of ${u}s`]),
    ...["villa", "suite", "room", "cottage"].flatMap((c) => [c, `About this ${c}`, `Book this ${c}`]),
    "Activities", "Cooking service", "Extras & facilities",
  ],
  pages: [],
};
for (const [where, list] of Object.entries(built)) for (const k of list) add(k, where);

// Error messages from the public API routes and the checks they run (src/lib/booking.ts,
// reservations.ts, contact.ts, reviews.ts, folio.ts, activity-times.ts, checkin-store.ts,
// turnstile.ts, rate-limit.ts). The forms show them through messageT(), which also matches
// the ones with values filled in, such as "Full Villa fits up to 8 guests."
const apiErrors = [
  "Invalid request.",
  "Too many requests. Please wait a few minutes and try again.",
  "Please complete the security check and try again.",
  "Something went wrong. Please try again or contact us.",
  "Something went wrong. Please try again.",
  "We couldn't send your request. Please call or WhatsApp us on {phone}.",
  "We couldn't send your message. Please call or WhatsApp us on {phone}.",
  "We couldn't send your message. Please try again later.",
  // availability and booking
  "Please choose a day.",
  "Unknown stay.",
  "Please give a valid date range.",
  "Couldn't load availability.",
  "Couldn't check availability right now. Please try again or contact us.",
  "Please choose your check-in and check-out dates.",
  "Check-in can't be in the past.",
  "Check-out must be after check-in.",
  "For stays longer than {n} nights, please contact us directly.",
  "At least one adult is required.",
  "Please check the number of children.",
  "Fits up to {n} guests",
  "Booked for your dates",
  "Please enter your name.",
  "Please enter a valid email address.",
  "Please enter a phone number.",
  "Please check your details - some are longer than expected.",
  "Please keep special requests under 3,000 characters.",
  "{stay} fits up to {n} guests.",
  "Sorry, the {stay} is already booked for some of your dates. Please choose other dates or another room.",
  "{activity}: up to {count} at a time. Please book the rest later from your QR page.",
  "{n} booking", "{n} bookings",
  // activity times
  "Please choose a day and time for {activity}.",
  "Please choose a day during your stay for {activity}.",
  "Sorry, {activity} is no longer free at that time. Please choose another time.",
  "Sorry, {activity} is not free at that time. Please choose another time.",
  "Activity not found.",
  "Please choose a day and time.",
  "This activity has already started. Please ask Reception to change it.",
  "Please choose a day during the stay.",
  "This activity can no longer be booked for a time. Please ask Reception.",
  "This link can no longer be used. Please ask Reception.",
  "Couldn't save the time. Please try again or call Reception.",
  // contact and reviews
  "Please write a short message (10+ characters).",
  "Please keep your message under 3,000 characters.",
  "Please choose an overall rating.",
  "Please check your ratings.",
  "Please write at least a few sentences (20+ characters).",
  "Please give your review a title.",
  "Please choose a trip type.",
  "Please confirm your review can be published.",
  // guest orders
  "Couldn't send the order. Please try again or call Reception.",
  "Orders can be added only while the guest is staying.",
  "This guest has already checked out.",
  "Please choose at least one item.",
  "Please order at most {n} different items at a time.",
  "Please choose a quantity from 1 to {n}.",
  "One of the items is no longer on the menu. Please refresh the page.",
  "Please write what you need in up to {n} letters.",
  "Please keep the note under 300 characters.",
  // payments
  "This payment link has expired. Please contact us for a new one.",
  "This payment has already been made. Thank you!",
  "This booking was cancelled. Please contact us.",
  "Online payment is not available right now. Please pay by bank transfer.",
  // guest check-in form
  "Couldn't send the form. Please try again or ask Reception.",
  "This link has expired or was already used. Please ask Reception for a new one.",
  "Invalid form.",
  'Please check "{field}".',
  '"{field}" is longer than expected.',
  "The {label} couldn't be read. Please sign again.",
  "The {label} is too large. Please clear it and sign again.",
  "guest signature", "staff signature",
  "Please enter the guest's name.",
  "Please check the email address.",
  "Please sign the form at the bottom.",
];
for (const k of apiErrors) add(k, "ui");

// The payment line of the bill email, from paidNote() in folio-mail.ts: "Paid by card, USD 120"
for (const k of ["Paid by {how}, {amount}", "Paid by {how}, {amount} at USD 1 = LKR {rate}"]) add(k, "pages");

// The default website content
const content = await import(pathToFileURL(path.join(root, "src/data/placeholder.ts")).href);
const alt = (m) => m?.alt;
for (const s of content.stays) {
  add(s.name, "ui");
  for (const t of [s.summary, s.description, s.size, s.bed, s.view, ...s.amenities, alt(s.image), ...(s.photos ?? []).map(alt)]) add(t, "pages");
  for (const r of s.occupancyRates ?? []) add(r.label, "ui");
  for (const r of s.rooms ?? []) {
    add(r.name, "ui");
    for (const t of [alt(r.image), ...(r.photos ?? []).map(alt)]) add(t, "pages");
  }
}
for (const e of content.experiences) {
  add(e.title, "ui");
  for (const t of [e.summary, e.description, e.duration, e.price, ...e.includes, ...(e.options ?? []).map((o) => o.label), alt(e.image), alt(e.wideImage)]) add(t, "pages");
}
for (const o of content.offers) {
  for (const t of [o.title, o.summary, o.saving, ...o.includes, o.validUntil]) add(t, "pages");
  if (o.package) add(o.package.label, "ui");
}
for (const x of content.extras) {
  add(x.name, "ui");
  add(x.description, "ui");
}
// Menu: the guest order page shows each part of the price list's names ("Breakfast: Continental")
for (const c of content.menu) {
  add(c.category, "ui");
  for (const i of c.items) {
    add(i.name, "ui");
    add(i.description, "pages");
    for (const part of i.description.split("·")) {
      const m = part.trim().match(/^(.*?)\s*:?\s*USD\s*[\d.]+/i);
      const label = m?.[1].replace(/[:\s]+$/, "").trim();
      if (label && !/options?$/i.test(label)) add(label, "ui");
    }
  }
}
for (const x of content.treatments) for (const t of [x.name, x.description, x.duration, x.price]) add(t, "pages");
for (const d of content.destinations) for (const t of [d.name, d.description, d.distance]) add(t, "pages");
for (const x of content.travelTimes) for (const t of [x.from, x.time]) add(t, "pages");
for (const f of content.faqs) for (const t of [f.question, f.answer]) add(t, "pages");
for (const g of content.gallery) add(g.label, "ui");
// The Google reviews, and the parts of where each came from ("Google review · Local Guide")
for (const r of content.reviews) for (const t of [r.title, r.text, ...r.origin.split(" · ")]) add(t, "pages");
for (const f of content.facilities) for (const t of [f.title, f.text]) add(t, "pages");
for (const s of content.stats) for (const t of [s.value, s.label]) add(t, "pages");
const h = content.homepage;
const walkStrings = (v) => (typeof v === "string" ? add(v, "pages") : v && typeof v === "object" ? Object.entries(v).forEach(([k, x]) => !/^(src|href|slug|id|image|video|poster)$/i.test(k) && walkStrings(x)) : null);
walkStrings(h);

// Text that isn't wording: prices, numbers, emails
for (const k of [...keys.keys()]) if (/^(USD|LKR)?\s*[\d.,\s\-–]+$/.test(k) || /^(https?:|\/)|@|^object-/.test(k)) keys.delete(k);

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(Object.fromEntries([...keys].sort(([a], [b]) => a.localeCompare(b))), null, 1));
  process.exit(0);
}

const counts = { ui: 0, pages: 0 };
for (const w of keys.values()) counts[w]++;
console.log(`${keys.size} keys (${counts.ui} ui, ${counts.pages} pages).`);
if (templates.length) {
  console.log(`\nt() calls built from a template (their keys are listed in \`built\` in this script):`);
  for (const t of templates) console.log(`  ${t}`);
}

// Check each dictionary: missing keys, and keys in the wrong part
let missing = 0;
for (const name of readdirSync(path.join(root, "src/lib/i18n/site"))) {
  const lang = name.replace(/\.ts$/, "");
  const dict = await import(pathToFileURL(path.join(root, "src/lib/i18n/site", name)).href);
  const out = [];
  for (const [k, w] of keys) {
    if (w === "ui" ? !(k in dict.ui) : !(k in dict.ui) && !(k in dict.pages)) out.push(k);
  }
  missing += out.length;
  console.log(`\n${lang}: ${out.length} missing`);
  for (const k of out.slice(0, 5)) console.log(`  ${JSON.stringify(k)}`);
}
process.exit(missing ? 1 : 0);
