import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin-auth";
import { PhotoError, deleteUpload, saveUpload, signUpload } from "@/lib/photo-store";
import { photosInUse } from "@/lib/content-store";
import { logActivity } from "@/lib/staff";

// POST /api/admin/photos - upload photos for the website.
//   { action: "sign" }            -> what the browser needs to send one photo to Cloudinary
//   { action: "save", publicId }  -> add that uploaded photo to the list
//   { action: "delete", id }      -> remove a photo the website isn't using
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let body: { action?: string; publicId?: unknown; id?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    if (body.action === "sign") return NextResponse.json(signUpload());
    if (body.action === "save") {
      const photo = await saveUpload(body.publicId, admin.name);
      await logActivity(admin.name, "Uploaded a photo", "photos", photo.publicId);
      return NextResponse.json({ photo });
    }
    if (body.action === "delete" && Number.isInteger(body.id)) {
      const photo = await deleteUpload(body.id as number, await photosInUse());
      await logActivity(admin.name, "Deleted a photo", "photos", photo.publicId);
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  } catch (error) {
    if (error instanceof PhotoError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Photo action failed", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
