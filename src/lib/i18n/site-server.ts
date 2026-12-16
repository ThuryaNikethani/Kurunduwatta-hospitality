// The visitor's website language in a server page or component (server only). Public pages
// live under app/[lang]; src/proxy.ts puts the language from the visitor's cookie in front of
// the address. Route handlers can't read it this way: they use siteI18nFor() in ./site-dictionaries.
import { lang } from "next/root-params";
import { validSiteLanguage, type SiteLanguage } from "./site";
import { siteI18nFor, siteUiDictionary } from "./site-dictionaries";

export async function getSiteLanguage(): Promise<SiteLanguage> {
  return validSiteLanguage(await lang());
}

export const getSiteUiDictionary = siteUiDictionary;

// t() for a server page or component: const { t } = await getSiteI18n();
export async function getSiteI18n() {
  return siteI18nFor(await getSiteLanguage());
}

export async function getSiteT() {
  return (await getSiteI18n()).t;
}
