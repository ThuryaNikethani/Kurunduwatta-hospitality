// Automatic translation of the text staff type in the admin (server only).
//
// When staff save prices, offers, the homepage or the menu, the text that has no translation yet
// is sent to a translation service, once per website language, and kept in content_translations
// (./content-translations). The website then shows it in the visitor's language.
//
// Switched on by one of these in the environment (see .env.example):
//   ANTHROPIC_API_KEY         - Claude (Anthropic)
//   GOOGLE_TRANSLATE_API_KEY  - Google Cloud Translation
// With neither, nothing is sent and new text stays in English, as before.
import Anthropic from "@anthropic-ai/sdk";
import { betaJSONSchemaOutputFormat } from "@anthropic-ai/sdk/helpers/beta/json-schema";
import { readSiteContent, type SiteContent } from "./content-store";
import { loadTranslations, saveAutoTranslations } from "./content-translations";
import { bundledSiteDictionary } from "./i18n/site-dictionaries";
import { siteLanguages, type SiteLanguage } from "./i18n/site";

export type TranslationService = "claude" | "google";

export function translationService(): TranslationService | null {
  if (process.env.ANTHROPIC_API_KEY) return "claude";
  if (process.env.GOOGLE_TRANSLATE_API_KEY) return "google";
  return null;
}

// The website's languages other than English
export const targetLanguages = siteLanguages.filter((l) => l.value !== "en");
type Target = (typeof targetLanguages)[number];

// ---------- Which text staff typed ----------

// Fields that hold addresses, photos or settings rather than words for visitors
const notText = new Set(["slug", "key", "image", "photo", "src", "photoPosition", "unit", "type", "featuredUntil", "perUnit"]);

// Every piece of visitor-facing text in the saved admin sections, once each
export function staffTexts(content: SiteContent): string[] {
  const found = new Set<string>();
  const walk = (value: unknown, key = "") => {
    if (notText.has(key)) return;
    if (typeof value === "string") {
      const text = value.trim();
      // Words to translate, not only a price such as "USD 12.00"
      if (/\p{L}{2,}/u.test(text.replace(/\b(USD|LKR|Rs)\b/g, ""))) found.add(text);
    } else if (Array.isArray(value)) {
      value.forEach((v) => walk(v));
    } else if (value && typeof value === "object") {
      for (const [k, v] of Object.entries(value)) walk(v, k);
    }
  };
  // Room rates are only numbers; the rest can all hold text
  const { stays: _rates, ...rest } = content;
  walk(rest);
  return [...found];
}

// Per language: the staff text that has neither a website translation nor a saved one
export async function missingTranslations(texts: string[]) {
  const missing = new Map<SiteLanguage, string[]>();
  for (const l of targetLanguages) {
    const [bundled, saved] = await Promise.all([bundledSiteDictionary(l.value), loadTranslations(l.value)]);
    const list = texts.filter((t) => !bundled?.[t] && !saved[t]);
    if (list.length) missing.set(l.value, list);
  }
  return missing;
}

// ---------- Translating ----------

const BATCH = 40; // lines per request

const braces = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
const stars = (s: string) => (s.match(/\*/g) ?? []).length;

// A translation is kept only if it keeps the {values} and *italic* marks and isn't empty or runaway
function usable(source: string, text: unknown): text is string {
  return (
    typeof text === "string" &&
    text.trim() !== "" &&
    braces(text) === braces(source) &&
    stars(text) === stars(source) &&
    text.length <= source.length * 4 + 80
  );
}

const instructions = (language: string) => `You translate text for the website of Kurunduwatta Villa & Cottages, a small villa hotel in a tea garden in Sri Lanka. The texts are written by the villa's staff: offers, activities, extras, homepage text and restaurant menu dishes.

Translate each English text into ${language}, for hotel guests reading the website.
- Write natural, friendly wording, as a local hotel would, not word for word.
- Sri Lankan dish names (for example Kiribath, Watalappan, Kottu, Pol Roti, Malu Ambul Thiyal) are names: write them in the ${language} script as they sound, and keep any explanation the English gives.
- Keep the villa's name, place names, prices, numbers, times, "USD" and measurements exactly as they are.
- Keep anything in {curly braces} unchanged, and keep *asterisks* around the matching words.
- A text that is only a name or a heading stays short.

Reply with exactly one translation for each text, in the same order.`;

const outputFormat = betaJSONSchemaOutputFormat({
  type: "object",
  properties: { translations: { type: "array", items: { type: "string" } } },
  required: ["translations"],
  additionalProperties: false,
});

let anthropic: Anthropic | null = null;

async function claudeTranslate(texts: string[], target: Target): Promise<(string | null)[]> {
  anthropic ??= new Anthropic();
  const response = await anthropic.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "medium", format: outputFormat },
    // If the model declines a text, the API retries it on a fallback model in the same call
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: instructions(target.english),
    messages: [{ role: "user", content: JSON.stringify({ texts }) }],
  });
  if (response.stop_reason === "refusal" || response.stop_reason === "max_tokens") {
    console.error(`Translating into ${target.english} stopped early: ${response.stop_reason}`);
    return texts.map(() => null);
  }
  const out = response.parsed_output?.translations ?? [];
  return texts.map((_, i) => out[i] ?? null);
}

// Google's codes for the website's languages, where they differ
const googleCodes: Partial<Record<SiteLanguage, string>> = { zh: "zh-CN" };

async function googleTranslate(texts: string[], target: Target): Promise<(string | null)[]> {
  const res = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(process.env.GOOGLE_TRANSLATE_API_KEY ?? "")}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ q: texts, source: "en", target: googleCodes[target.value] ?? target.value, format: "text" }),
  });
  if (!res.ok) throw new Error(`Google Translate answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = (await res.json()) as { data?: { translations?: { translatedText?: string }[] } };
  const out = data.data?.translations ?? [];
  return texts.map((_, i) => out[i]?.translatedText ?? null);
}

export type TranslateResult = { service: TranslationService | null; translated: number; failed: number };

// Translates the staff text that has no translation yet, into every website language, and saves it.
// texts: which text to look at (default: everything staff saved). Lines that fail stay in English
// and are tried again next time.
export async function translateMissing(texts?: string[]): Promise<TranslateResult> {
  const service = translationService();
  if (!service) return { service, translated: 0, failed: 0 };
  const missing = await missingTranslations(texts ?? staffTexts(await readSiteContent()));
  const translate = service === "claude" ? claudeTranslate : googleTranslate;

  const perLanguage = await Promise.all(
    targetLanguages.map(async (target) => {
      const list = missing.get(target.value) ?? [];
      let translated = 0;
      let failed = 0;
      for (let i = 0; i < list.length; i += BATCH) {
        const batch = list.slice(i, i + BATCH);
        try {
          const out = await translate(batch, target);
          const rows = batch.flatMap((source, j) => (usable(source, out[j]) ? [{ source, text: out[j]!.trim() }] : []));
          await saveAutoTranslations(target.value, rows); // saved batch by batch, so a timeout keeps what was done
          translated += rows.length;
          failed += batch.length - rows.length;
        } catch (error) {
          console.error(`Translating into ${target.english} failed`, error);
          failed += batch.length;
        }
      }
      return { translated, failed };
    }),
  );
  return {
    service,
    translated: perLanguage.reduce((n, r) => n + r.translated, 0),
    failed: perLanguage.reduce((n, r) => n + r.failed, 0),
  };
}
