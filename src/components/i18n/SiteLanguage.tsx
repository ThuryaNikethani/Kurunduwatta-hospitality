"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { SITE_LANGUAGE_COOKIE, siteDir, siteLanguages, siteLocale, siteMessageT, siteT, type SiteLanguage } from "@/lib/i18n/site";
import type { Dictionary } from "@/lib/i18n/translate";
import { I18nContext } from "./I18nContext";

type SiteI18n = {
  language: SiteLanguage;
  t: ReturnType<typeof siteT>;
  messageT: ReturnType<typeof siteMessageT>;
  locale: string;
  dir: "ltr" | "rtl";
};

const Context = createContext<SiteI18n | null>(null);

// Gives the public website's client components the visitor's language (app/[lang]/layout.tsx)
export function SiteLanguageProvider({ language, dictionary, children }: { language: SiteLanguage; dictionary: Dictionary | null; children: React.ReactNode }) {
  const value = useMemo(
    () => ({ language, t: siteT(dictionary), messageT: siteMessageT(dictionary), locale: siteLocale(language), dir: siteDir(language) }),
    [language, dictionary],
  );
  return (
    <Context.Provider value={value}>
      <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
    </Context.Provider>
  );
}

const english: SiteI18n = { language: "en", t: siteT(null), messageT: siteMessageT(null), locale: "en-GB", dir: "ltr" };

// In a client component of the public website: const { t } = useSiteT();
// English when used outside the website (e.g. in a test page).
export const useSiteT = () => useContext(Context) ?? english;

// True inside the public website (false on the admin pages)
export const useInSite = () => useContext(Context) !== null;

export function chooseSiteLanguage(value: SiteLanguage) {
  document.cookie = `${SITE_LANGUAGE_COOKIE}=${value}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  // A full reload, so no page already loaded in the old language is shown again
  window.location.reload();
}

// The language menu in the website header: a flag, the language's own name and its name in English.
// Flags are pictures (public/flags), as Windows shows flag emoji as two letters.
export function LanguagePicker() {
  const { language, t } = useSiteT();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const current = siteLanguages.find((l) => l.value === language)!;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={t("Language")}
        className="flex items-center gap-1.5 py-2 hover:opacity-70"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a tiny picture, no resizing needed */}
        <img
          src={`/flags/${current.country.toLowerCase()}.svg`}
          alt=""
          width={24}
          height={18}
          className="h-[18px] w-6 rounded-sm object-cover ring-1 ring-current/20"
        />
        <span className="text-xs font-semibold tracking-wide">{current.value.toUpperCase()}</span>
      </button>

      {open && (
        <div
          data-lenis-prevent
          className="absolute end-0 top-full z-[80] mt-2 max-h-[75vh] w-72 overflow-y-auto rounded-xl border border-amber/20 bg-moss p-2 text-cream shadow-2xl"
        >
          <ul role="listbox" aria-label={t("Language")}>
            {siteLanguages.map((l) => {
              const selected = l.value === language;
              return (
                <li key={l.value} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    lang={l.value}
                    // every row laid out the same way, also Arabic: only its name reads right to left
                    dir="ltr"
                    onClick={() => (selected ? setOpen(false) : chooseSiteLanguage(l.value))}
                    className={`flex w-full items-center gap-4 rounded-lg border px-3 py-2.5 text-start transition-colors ${
                      selected ? "border-amber/40 bg-white/10" : "border-transparent hover:bg-white/5"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- a tiny picture, no resizing needed */}
                    <img
                      src={`/flags/${l.country.toLowerCase()}.svg`}
                      alt=""
                      width={28}
                      height={21}
                      loading="lazy"
                      className="h-[21px] w-7 shrink-0 rounded-sm object-cover ring-1 ring-white/20"
                    />
                    <span className="min-w-0 flex-1 text-left" dir={siteDir(l.value)}>
                      <span className="block text-base font-medium leading-tight">{l.native}</span>
                      {l.native !== l.english && <span className="block text-sm leading-tight text-leaf/80">{l.english}</span>}
                    </span>
                    {l.value !== "en" && (
                      <span title={t("Translated automatically. Some words may not be exact.")} className="shrink-0 text-amber/70">
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                          <path d="M12 3.5L2.5 20h19L12 3.5z" strokeLinejoin="round" />
                          <path d="M12 10v4.5M12 17.2v.3" strokeLinecap="round" />
                        </svg>
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
