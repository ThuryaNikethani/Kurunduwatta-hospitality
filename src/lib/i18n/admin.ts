// The admin / staff screens in English or Sinhala (safe to import in the browser). Each staff
// member picks a language with the switch at the top of the admin pages; it is kept in a
// cookie in their own browser.
import { si } from "./admin-si";
import { makeMessageT, makeT, type Dictionary } from "./translate";

export const adminLanguages = [
  { value: "en", label: "English" },
  { value: "si", label: "සිංහල" },
] as const;
export type AdminLanguage = (typeof adminLanguages)[number]["value"];

export const ADMIN_LANGUAGE_COOKIE = "kv-admin-lang";

export const validAdminLanguage = (value: unknown): AdminLanguage => (value === "si" ? "si" : "en");

const dictionaries: Record<AdminLanguage, Dictionary | null> = { en: null, si };

export const adminT = (language: AdminLanguage) => makeT(dictionaries[language]);

// For messages from the server (errors), which arrive already filled in
export const adminMessageT = (language: AdminLanguage) => makeMessageT(dictionaries[language]);

// Dates and times in the staff member's language
export const adminLocale = (language: AdminLanguage) => (language === "si" ? "si-LK" : "en-GB");
