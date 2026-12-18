// The public website in 12 languages (safe to import in the browser). A visitor picks one in the
// language menu at the top of the page; it is kept in a cookie in their own browser and the web
// address stays the same (src/proxy.ts serves the page in that language).
//
// The website's own wording is in the dictionaries (./site/*). What staff type in the admin pages
// (offers, activities, homepage text, menu) is translated automatically when a translation key is
// set (src/lib/auto-translate.ts), and stays in English otherwise. Reviews stay as the guest wrote them.
import { makeMessageT, makeT, type Dictionary } from "./translate";

export const siteLanguages = [
  { value: "en", country: "GB", native: "English", english: "English", locale: "en-GB" },
  { value: "zh", country: "CN", native: "中文", english: "Chinese", locale: "zh-CN" },
  { value: "ja", country: "JP", native: "日本語", english: "Japanese", locale: "ja-JP" },
  { value: "es", country: "ES", native: "Español", english: "Spanish", locale: "es-ES" },
  { value: "fr", country: "FR", native: "Français", english: "French", locale: "fr-FR" },
  { value: "ru", country: "RU", native: "Русский", english: "Russian", locale: "ru-RU" },
  { value: "si", country: "LK", native: "සිංහල", english: "Sinhala", locale: "si-LK" },
  { value: "ar", country: "SA", native: "العربية", english: "Arabic", locale: "ar" },
  { value: "it", country: "IT", native: "Italiano", english: "Italian", locale: "it-IT" },
  { value: "de", country: "DE", native: "Deutsch", english: "German", locale: "de-DE" },
  { value: "ta", country: "IN", native: "தமிழ்", english: "Tamil", locale: "ta-LK" },
  { value: "hi", country: "IN", native: "हिन्दी", english: "Hindi", locale: "hi-IN" },
] as const;

export type SiteLanguage = (typeof siteLanguages)[number]["value"];

export const DEFAULT_SITE_LANGUAGE: SiteLanguage = "en";
export const SITE_LANGUAGE_COOKIE = "kv-lang";

export const isSiteLanguage = (value: unknown): value is SiteLanguage => siteLanguages.some((l) => l.value === value);
export const validSiteLanguage = (value: unknown): SiteLanguage => (isSiteLanguage(value) ? value : DEFAULT_SITE_LANGUAGE);

// Dates and numbers in the visitor's language
export const siteLocale = (language: SiteLanguage) => siteLanguages.find((l) => l.value === language)!.locale;

// Arabic reads right to left
export const siteDir = (language: SiteLanguage): "rtl" | "ltr" => (language === "ar" ? "rtl" : "ltr");

export const siteT = (dictionary: Dictionary | null) => makeT(dictionary);
export const siteMessageT = (dictionary: Dictionary | null) => makeMessageT(dictionary);
