"use client";

import { createContext, useContext } from "react";
import { makeMessageT, makeT, type T } from "@/lib/i18n/translate";

export type I18n = { t: T; messageT: (message: string) => string; locale: string; dir: "ltr" | "rtl" };

// The language of whichever part of the site a shared component is in: the public website's
// (SiteLanguageProvider) or the admin dashboard's (AdminLanguageProvider). English otherwise.
export const I18nContext = createContext<I18n>({ t: makeT(null), messageT: makeMessageT(null), locale: "en-GB", dir: "ltr" });

// In a component used by both the website and the admin pages (e.g. the activity time picker)
export const useT = () => useContext(I18nContext);
