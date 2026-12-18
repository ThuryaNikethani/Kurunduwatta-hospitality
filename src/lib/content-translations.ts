// The website's other languages for text staff typed in the admin (server only): new offers,
// activities, extras, homepage text and menu dishes. src/lib/auto-translate.ts fills them in when
// staff save; staff can correct any line in /admin/translations. The website's own wording is in
// the dictionaries (src/lib/i18n/site/*), which always win over these.
import { cache } from "react";
import { getDb } from "./db";

export type StoredTranslation = { source: string; lang: string; text: string; byStaff: boolean; updatedBy: string; updatedAt: string };

const noDatabase = () => process.env.NEXT_PHASE === "phase-production-build" && !process.env.DATABASE_URL;

// English text -> translation, for one language. Read once per page render; if the database
// can't be reached the English is shown.
export const loadTranslations = cache(async (lang: string): Promise<Record<string, string>> => {
  if (lang === "en" || noDatabase()) return {};
  try {
    const db = await getDb();
    const rows = await db.query<{ source: string; text: string }>("SELECT source, text FROM content_translations WHERE lang = $1", [lang]);
    return Object.fromEntries(rows.map((r) => [r.source, r.text]));
  } catch (error) {
    console.error("Loading translations failed", error);
    return {};
  }
});

export async function allTranslations(): Promise<StoredTranslation[]> {
  const db = await getDb();
  return db.query<StoredTranslation>(
    `SELECT source, lang, text, by_staff AS "byStaff", updated_by AS "updatedBy", updated_at::text AS "updatedAt" FROM content_translations`,
  );
}

// Automatic translations: a line staff corrected by hand is never replaced.
export async function saveAutoTranslations(lang: string, rows: { source: string; text: string }[]) {
  if (!rows.length) return;
  const db = await getDb();
  await db.transaction(async (query) => {
    for (const r of rows) {
      await query(
        `INSERT INTO content_translations (source, lang, text, by_staff, updated_by, updated_at) VALUES ($1, $2, $3, false, 'auto', now())
         ON CONFLICT (source, lang) DO UPDATE SET text = EXCLUDED.text, updated_by = 'auto', updated_at = now()
         WHERE content_translations.by_staff = false`,
        [r.source, lang, r.text],
      );
    }
  });
}

// A staff member's own wording for one line. Empty text removes it, so the English shows again
// (and the next automatic translation can fill it in).
export async function saveStaffTranslation(source: string, lang: string, text: string, staffName: string) {
  const db = await getDb();
  if (!text) {
    await db.query("DELETE FROM content_translations WHERE source = $1 AND lang = $2", [source, lang]);
    return;
  }
  await db.query(
    `INSERT INTO content_translations (source, lang, text, by_staff, updated_by, updated_at) VALUES ($1, $2, $3, true, $4, now())
     ON CONFLICT (source, lang) DO UPDATE SET text = EXCLUDED.text, by_staff = true, updated_by = EXCLUDED.updated_by, updated_at = now()`,
    [source, lang, text, staffName],
  );
}
