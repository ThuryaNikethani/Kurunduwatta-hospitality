// The website's dictionaries on the server (server only), for pages and for emails, receipts and
// bills sent in a guest's language. Route handlers pass the language themselves (from the
// visitor's cookie or the booking); pages use getSiteI18n() in ./site-server.
import type { Dictionary } from "./translate";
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

// The component wording only, for the browser (English needs none)
export async function siteUiDictionary(language: SiteLanguage): Promise<Dictionary | null> {
  return language === "en" ? null : (await load[language]()).ui;
}

async function siteDictionary(language: SiteLanguage): Promise<Dictionary | null> {
  if (language === "en") return null;
  const { ui, pages } = await load[language]();
  return { ...ui, ...pages };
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
