import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdmin } from "@/lib/admin-auth";
import { translateMissing } from "@/lib/auto-translate";
import { saveStaffTranslation } from "@/lib/content-translations";
import { isSiteLanguage } from "@/lib/i18n/site";
import { logActivity } from "@/lib/staff";

// Translating everything still missing can take a while (one request per language)
export const maxDuration = 60;

// POST /api/admin/translations
//   { action: "translate" }                   - translate all staff text that has no translation yet
//   { action: "save", source, lang, text }    - a staff member's own wording for one line ("" = remove)
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let body: { action?: string; source?: unknown; lang?: unknown; text?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    if (body.action === "translate") {
      const result = await translateMissing();
      if (!result.service) return NextResponse.json({ error: "Automatic translation is off. Add a translation key in Vercel first." }, { status: 400 });
      if (result.translated) {
        await logActivity(admin.name, "Translated new website text", "prices");
        revalidatePath("/", "layout");
      }
      return NextResponse.json({ ok: true, translated: result.translated, failed: result.failed });
    }

    if (body.action === "save") {
      const source = typeof body.source === "string" ? body.source : "";
      const text = typeof body.text === "string" ? body.text.trim() : "";
      if (!source || !isSiteLanguage(body.lang) || body.lang === "en") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
      if (text.length > 2000) return NextResponse.json({ error: "Please keep the translation under 2,000 characters." }, { status: 400 });
      await saveStaffTranslation(source, body.lang, text, admin.name);
      await logActivity(admin.name, "Corrected a website translation", "prices");
      revalidatePath("/", "layout");
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  } catch (error) {
    console.error("Translations request failed", error);
    return NextResponse.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}
