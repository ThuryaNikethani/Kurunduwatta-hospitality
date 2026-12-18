"use client";

import { createContext, useContext, useMemo } from "react";
import { useRouter } from "next/navigation";
import { I18nContext } from "@/components/i18n/I18nContext";
import { ADMIN_LANGUAGE_COOKIE, adminLanguages, adminLocale, adminMessageT, adminT, type AdminLanguage } from "@/lib/i18n/admin";
import { makeT, type Dictionary } from "@/lib/i18n/translate";
import { itemName } from "@/lib/i18n/pos-names";

type AdminI18n = {
  language: AdminLanguage;
  t: ReturnType<typeof adminT>;
  messageT: ReturnType<typeof adminMessageT>;
  locale: string;
  // A dish, activity or extra's name (as on the guest order list) in the staff member's language
  nameT: (name: string) => string;
};

const Context = createContext<AdminI18n>({ language: "en", t: adminT("en"), messageT: adminMessageT("en"), locale: "en-GB", nameT: (name) => name });

// Gives the admin screens the staff member's language (read from their cookie by the admin layout).
// names: Sinhala names of dishes, activities and extras (src/lib/i18n/admin-names.ts).
export function AdminLanguageProvider({ language, names, children }: { language: AdminLanguage; names?: Dictionary; children: React.ReactNode }) {
  const value = useMemo(() => {
    const nt = names ? makeT(names) : null;
    return {
      language,
      t: adminT(language),
      messageT: adminMessageT(language),
      locale: adminLocale(language),
      nameT: (name: string) => (nt ? itemName(name, nt) : name),
    };
  }, [language, names]);
  return (
    <Context.Provider value={value}>
      <I18nContext.Provider value={{ ...value, dir: "ltr" }}>{children}</I18nContext.Provider>
    </Context.Provider>
  );
}

// In a client component: const { t } = useAdminT();
export const useAdminT = () => useContext(Context);

// English | සිංහල switch for the admin top bar and sign-in pages
export function AdminLanguageSwitch({ className = "" }: { className?: string }) {
  const { language, t } = useAdminT();
  const router = useRouter();
  const choose = (value: AdminLanguage) => {
    document.cookie = `${ADMIN_LANGUAGE_COOKIE}=${value}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    router.refresh();
  };
  return (
    <div className={`flex items-center gap-1 text-xs ${className}`} role="group" aria-label={t("Language")}>
      {adminLanguages.map((l) => (
        <button
          key={l.value}
          type="button"
          lang={l.value}
          onClick={() => choose(l.value)}
          aria-pressed={language === l.value}
          className={`rounded-lg border px-2.5 py-1.5 transition-colors ${
            language === l.value ? "border-forest bg-forest text-cream" : "border-forest/20 text-forest hover:border-forest/50"
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
