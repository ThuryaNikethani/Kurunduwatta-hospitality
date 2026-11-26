import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdmin } from "@/lib/admin-auth";
import { ContentError, contentSections, restoreSiteContent, saveSiteContent, type ContentSection } from "@/lib/content-store";
import { logActivity } from "@/lib/staff";

const sectionLabels: Record<ContentSection, string> = {
  stays: "room rates",
  offers: "offers & packages",
  extras: "extras prices",
  experiences: "experience prices",
  homepage: "homepage text and photos",
};

// POST /api/admin/prices { section, value } - save one section of /admin/prices or /admin/homepage.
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
