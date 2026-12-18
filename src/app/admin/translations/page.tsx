import type { Metadata } from "next";
import { getAdminT } from "@/lib/i18n/admin-server";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { loadSiteContent } from "@/lib/content-store";
import { allTranslations } from "@/lib/content-translations";
import { staffTexts, targetLanguages, translationService } from "@/lib/auto-translate";
import { bundledSiteDictionary } from "@/lib/i18n/site-dictionaries";
import { isSiteLanguage, type SiteLanguage } from "@/lib/i18n/site";
import Container from "@/components/ui/Container";
import TranslationsEditor from "@/components/admin/TranslationsEditor";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Translations"), robots: { index: false } };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// The other languages of the text staff typed in the admin (offers, activities, extras, homepage,
// menu): filled in automatically when a translation key is set, and correctable here.
export default async function AdminTranslationsPage({ searchParams }: Props) {
  if (!(await getAdmin())) redirect("/admin/login");
  const t = await getAdminT();
  const param = (await searchParams).lang;
  const lang: SiteLanguage = isSiteLanguage(param) && param !== "en" ? param : "si";

  const [content, saved] = await Promise.all([loadSiteContent(), allTranslations()]);
  const texts = staffTexts(content);
  const bundled = Object.fromEntries(await Promise.all(targetLanguages.map(async (l) => [l.value, (await bundledSiteDictionary(l.value)) ?? {}] as const)));
  const savedFor = (l: string) => new Map(saved.filter((s) => s.lang === l).map((s) => [s.source, s]));

  // Only the text the website's own dictionaries don't already translate
  const needed = (l: SiteLanguage) => texts.filter((x) => !bundled[l][x]);
  const languages = targetLanguages.map((l) => {
    const have = savedFor(l.value);
    return { value: l.value, english: l.english, native: l.native, missing: needed(l.value).filter((x) => !have.has(x)).length };
  });
  const have = savedFor(lang);
  const rows = needed(lang).map((source) => {
    const s = have.get(source);
    return { source, text: s?.text ?? "", byStaff: s?.byStaff ?? false, updatedBy: s?.updatedBy ?? "" };
  });

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Translations")}</h1>
        <p className="mt-2 mb-8 max-w-3xl text-sm text-muted">
          {t("Text you add or change in Prices & offers, Homepage and Restaurant menu, in the website's other languages. The website's own wording is translated already and isn't listed here.")}
        </p>
        <TranslationsEditor lang={lang} languages={languages} rows={rows} service={translationService()} />
      </Container>
    </section>
  );
}
