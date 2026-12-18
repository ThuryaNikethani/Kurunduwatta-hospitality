// The website's dictionaries on the server (server only), for pages and for emails, receipts and
// bills sent in a guest's language. Route handlers pass the language themselves (from the
// visitor's cookie or the booking); pages use getSiteI18n() in ./site-server.
import type { Dictionary } from "./translate";
import { loadTranslations } from "../content-translations";
import { SITE_LANGUAGE_COOKIE, siteDir, siteLocale, siteMessageT, siteT, validSiteLanguage, type SiteLanguage } from "./site";

type Dictionaries = { ui: Dictionary; pages: Dictionary };

const load: Record<Exclude<SiteLanguage, "en">, () => Promise<Dictionaries>> = {
  zh: () => import("./site/zh"),
  ja: () => import("./site/ja"),
  es: () => import("./site/es"),
  fr: () => import("./site/fr"),
  ru: () => import("./site/ru"),
  si: () => import("./site/si"),
  ar: () => import("./site/ar"),
  it: () => import("./site/it"),
  de: () => import("./site/de"),
  ta: () => import("./site/ta"),
  hi: () => import("./site/hi"),
};

// The component wording, for the browser (English needs none), with the translations of text staff
// typed in the admin (menu dishes, activities... on the guest order page)
export async function siteUiDictionary(language: SiteLanguage): Promise<Dictionary | null> {
  if (language === "en") return null;
  const [{ ui }, staff] = await Promise.all([load[language](), loadTranslations(language)]);
  return { ...staff, ...ui };
}

// The website's own wording only, as it ships in src/lib/i18n/site (no database)
export async function bundledSiteDictionary(language: SiteLanguage): Promise<Dictionary | null> {
  if (language === "en") return null;
  const { ui, pages } = await load[language]();
  return { ...ui, ...pages };
}

// Everything: the website's own wording first, then the translations of text staff typed in the admin
async function siteDictionary(language: SiteLanguage): Promise<Dictionary | null> {
  if (language === "en") return null;
  const [bundled, staff] = await Promise.all([bundledSiteDictionary(language), loadTranslations(language)]);
  return { ...staff, ...bundled };
}

export type SiteI18n = {
  language: SiteLanguage;
  t: ReturnType<typeof siteT>;
  messageT: ReturnType<typeof siteMessageT>;
  locale: string;
  dir: "ltr" | "rtl";
};

export async function siteI18nFor(value: unknown): Promise<SiteI18n> {
  const language = validSiteLanguage(value);
  const dictionary = await siteDictionary(language);
  return { language, t: siteT(dictionary), messageT: siteMessageT(dictionary), locale: siteLocale(language), dir: siteDir(language) };
}

// English, for emails to the villa team
export const englishI18n: SiteI18n = { language: "en", t: siteT(null), messageT: siteMessageT(null), locale: "en-GB", dir: "ltr" };

// The visitor's language from a request's cookie (route handlers)
export function requestLanguage(request: Request): SiteLanguage {
  const cookie = request.headers.get("cookie") ?? "";
  const value = cookie.match(new RegExp(`(?:^|;\\s*)${SITE_LANGUAGE_COOKIE}=([^;]+)`))?.[1];
  return validSiteLanguage(value);
}
