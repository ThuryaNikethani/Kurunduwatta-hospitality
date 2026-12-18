"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { button, field } from "./ContentSection";
import { useAdminT } from "@/components/admin/AdminLanguage";

type Row = { source: string; text: string; byStaff: boolean; updatedBy: string };
type Language = { value: string; english: string; native: string; missing: number };
type Props = { lang: string; languages: Language[]; rows: Row[]; service: "claude" | "google" | null };

async function post(body: Record<string, unknown>) {
  const res = await fetch("/api/admin/translations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Couldn't save. Please try again."); // shown through messageT
  return data;
}

export default function TranslationsEditor({ lang, languages, rows, service }: Props) {
  const router = useRouter();
  const { t, messageT } = useAdminT();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const current = languages.find((l) => l.value === lang);
  const totalMissing = languages.reduce((n, l) => n + l.missing, 0);
  const shown = onlyMissing ? rows.filter((r) => !r.text) : rows;

  async function translateAll() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const data = await post({ action: "translate" });
      setNotice(
        data.failed
          ? t("{count} lines translated. {failed} couldn't be translated; they stay in English for now.", { count: data.translated, failed: data.failed })
          : t("{count} lines translated.", { count: data.translated }),
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? messageT(err.message) : t("Couldn't save."));
    }
    setBusy(false);
  }

  return (
    <div className="space-y-6">
      <div className="border border-forest/10 bg-cream p-6">
        {service ? (
          <p className="text-sm">
            ✓ {t("Automatic translation is on ({service}). New text is translated a few seconds after you save.", { service: service === "claude" ? "Claude" : "Google Translate" })}
          </p>
        ) : (
          <p className="text-sm text-amber-deep">
            {t("Automatic translation is off, so new text shows in English in the other languages. To switch it on, add ANTHROPIC_API_KEY (Claude) or GOOGLE_TRANSLATE_API_KEY (Google Translate) in Vercel. You can still type translations below yourself.")}
          </p>
        )}
        {service && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" disabled={busy || totalMissing === 0} onClick={translateAll} className={`${button} border-forest bg-forest text-cream hover:bg-moss`}>
              {busy ? t("Translating…") : t("Translate missing text now")}
            </button>
            <span className="text-xs text-muted">{t("{count} lines not translated yet, in all languages.", { count: totalMissing })}</span>
          </div>
        )}
        {error && <p role="alert" className="mt-3 text-xs text-amber-deep">{error}</p>}
        {notice && <p className="mt-3 text-xs text-leaf-deep">✓ {notice}</p>}
      </div>

      <nav className="flex flex-wrap gap-2" aria-label={t("Language")}>
        {languages.map((l) => (
          <Link
            key={l.value}
            href={`/admin/translations?lang=${l.value}`}
            lang={l.value}
            aria-current={l.value === lang ? "page" : undefined}
            className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${l.value === lang ? "border-forest bg-forest text-cream" : "border-forest/20 hover:border-forest/50"}`}
          >
            {l.native}
            {l.missing > 0 && <span className="ml-1.5 rounded-full bg-amber-deep px-1.5 text-[10px] text-cream">{l.missing}</span>}
          </Link>
        ))}
      </nav>

      <div className="border border-forest/10 bg-cream p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-3xl">{current ? `${current.native} (${current.english})` : lang}</h2>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />
            {t("Show only text not translated yet")}
          </label>
        </div>
        {shown.length === 0 ? (
          <p className="mt-6 text-sm text-muted">{rows.length === 0 ? t("Nothing to translate: all the text staff added is translated already.") : t("Everything here is translated.")}</p>
        ) : (
          <ul className="mt-6 space-y-6">
            {shown.map((row) => (
              <TranslationRow key={`${lang}:${row.source}`} lang={lang} row={row} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function TranslationRow({ lang, row }: { lang: string; row: Row }) {
  const router = useRouter();
  const { t, messageT } = useAdminT();
  const [text, setText] = useState(row.text);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const changed = text.trim() !== row.text;

  async function save() {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await post({ action: "save", source: row.source, lang, text });
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? messageT(err.message) : t("Couldn't save."));
    }
    setBusy(false);
  }

  const status = !row.text ? t("Not translated yet (shows in English)") : row.byStaff ? t("Corrected by {name}", { name: row.updatedBy }) : t("Translated automatically");

  return (
    <li className="grid gap-3 border-b border-forest/10 pb-6 lg:grid-cols-2">
      <div>
        <p className="eyebrow">{t("English")}</p>
        <p className="mt-2 whitespace-pre-line text-sm">{row.source}</p>
      </div>
      <div>
        <label className="block">
          <span className="eyebrow">{status}</span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={`${field} min-h-20 resize-y`} maxLength={2000} />
        </label>
        <div className="mt-2 flex items-center gap-3">
          <button type="button" disabled={busy || !changed} onClick={save} className={`${button} border-forest/30 hover:border-forest`}>
            {busy ? t("Saving…") : t("Save")}
          </button>
          {saved && !changed && <span className="text-xs text-leaf-deep">✓ {t("Saved")}</span>}
          {error && <span role="alert" className="text-xs text-amber-deep">{error}</span>}
        </div>
      </div>
    </li>
  );
}
