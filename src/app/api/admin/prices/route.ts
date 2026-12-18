import { NextResponse, after } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdmin } from "@/lib/admin-auth";
import { ContentError, contentSections, restoreSiteContent, saveSiteContent, type ContentSection } from "@/lib/content-store";
import { logActivity } from "@/lib/staff";
import { translateMissing, translationService } from "@/lib/auto-translate";

// Room for the automatic translation that runs after a save (see below)
export const maxDuration = 60;

const sectionLabels: Record<ContentSection, string> = {
  stays: "room rates",
  offers: "offers & packages",
  extras: "extras prices",
  experiences: "experience prices",
  homepage: "homepage text and photos",
  menu: "restaurant menu",
};

// POST /api/admin/prices { section, value } - save one section of /admin/prices, /admin/homepage or /admin/menu.
// { section, restore: true } puts that section back to the original prices.
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let body: { section?: ContentSection; value?: unknown; restore?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body.section || !contentSections.includes(body.section)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    if (body.restore) {
      await restoreSiteContent(body.section);
      await logActivity(admin.name, `Restored the original ${sectionLabels[body.section]}`, "prices");
    } else {
      await saveSiteContent(body.section, body.value, admin.name);
      await logActivity(admin.name, `Updated ${sectionLabels[body.section]}`, "prices");
      // New or changed text into the website's other languages, after the answer has gone back,
      // so saving stays quick. Text that fails stays in English until the next save or until
      // staff press "Translate missing text" in /admin/translations.
      if (translationService()) {
        after(async () => {
          try {
            const result = await translateMissing();
            if (result.translated) revalidatePath("/", "layout");
          } catch (error) {
            console.error("Automatic translation failed", error);
          }
        });
      }
    }
    // Show the new prices on every page straight away
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof ContentError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Saving prices failed", error);
    return NextResponse.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}
