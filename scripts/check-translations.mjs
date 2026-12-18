// Checks the admin Sinhala translation: node scripts/check-translations.mjs
//
// 1. Every t("...") / t(`...`) text in the admin and staff screens (and the emails to the
//    villa team) must be in the Sinhala
//    dictionary (src/lib/i18n/admin-si.ts).
// 2. Lists text that looks like it was left out of t(): words between JSX tags, and
//    placeholder / aria-label / title / alt attributes written in English.
//    Lines between "check-translations: off" and "check-translations: on" are left out
//    (e.g. the printed check-in form, which stays in English like the paper copy).
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const folders = ["src/app/admin", "src/components/admin", "src/components/pos"];
// Guest screens: translated with the website's languages, not here
const skip = new Set(["src/components/pos/GuestOrder.tsx", "src/components/pos/GuestActivities.tsx"]);

const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.tsx?$/.test(name)) files.push(full);
  }
};
for (const f of folders) walk(path.join(root, f));
// The emails to the villa team (Sinhala and English)
files.push(path.join(root, "src/lib/email-templates-team.ts"));

// The dictionary's keys: the quoted text before each ": " at the start of a line
const dictSource = readFileSync(path.join(root, "src/lib/i18n/admin-si.ts"), "utf8");
const keys = new Set();
for (const m of dictSource.matchAll(/^\s*("(?:[^"\\]|\\.)*")\s*:/gm)) keys.add(JSON.parse(m[1]));

const unescape = (s) => s.replace(/\\(["'`\\])/g, "$1");
let missing = 0;
let loose = 0;
for (const file of files) {
  const rel = path.relative(root, file).replaceAll("\\", "/");
  if (skip.has(rel)) continue;
  const src = readFileSync(file, "utf8");
  const lines = src.split("\n");
  // t("...") and t(`...`) with no ${} inside
  for (const m of src.matchAll(/(?<![.\w])(?:t|tr)\(\s*(?:"((?:[^"\\]|\\.)*)"|`((?:[^`\\$]|\\.)*)`)/g)) {
    const text = unescape(m[1] ?? m[2]);
    if (!keys.has(text)) {
      const line = src.slice(0, m.index).split("\n").length;
      console.log(`MISSING  ${rel}:${line}  ${JSON.stringify(text)}`);
      missing++;
    }
  }
  // Menu and option labels passed to t() later: { label: "..." }
  for (const m of src.matchAll(/\blabel: "((?:[^"\\]|\\.)*)"/g)) {
    const text = unescape(m[1]);
    if (/[A-Za-z]{2,}/.test(text) && !keys.has(text)) {
      const line = src.slice(0, m.index).split("\n").length;
      console.log(`MISSING  ${rel}:${line}  ${JSON.stringify(text)} (label)`);
      missing++;
    }
  }
  // Possible text left out of t()
  let off = false;
  lines.forEach((line, i) => {
    if (line.includes("check-translations: off")) off = true;
    if (line.includes("check-translations: on")) off = false;
    if (off || /^\s*(\/\/|\*|\/\*)/.test(line) || line.includes("check-translations: ignore")) return;
    const found = [];
    for (const m of line.matchAll(/>([^<>{}]*[A-Za-z]{2,}[^<>{}]*)</g)) found.push(m[1].trim());
    const jsxText = line.trim().match(/^([A-Z][A-Za-z ,.'’()-]*[a-z][A-Za-z ,.'’?!()-]*)$/);
    if (jsxText && !/^(import|export|return|const|let|if|else|type)\b/.test(jsxText[1])) found.push(jsxText[1]);
    for (const m of line.matchAll(/\b(placeholder|aria-label|title|alt)="([^"]*[A-Za-z]{2,}[^"]*)"/g)) found.push(`${m[1]}="${m[2]}"`);
    for (const text of found) {
      if (!text || /^[\s\d.,:;·×→←+\-–—/%$#()]*$/.test(text)) continue;
      console.log(`LOOSE    ${rel}:${i + 1}  ${text}`);
      loose++;
    }
  });
}
console.log(`\n${missing} missing from the dictionary, ${loose} possibly not wrapped in t().`);
process.exit(missing ? 1 : 0);
