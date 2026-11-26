// Photos uploaded by staff (server only).
// The browser sends the file straight to Cloudinary with a signature from us (so big photos
// don't pass through the website), then we look the photo up on Cloudinary and add it to the list.
import { createHash } from "node:crypto";
import { getDb } from "./db";

export type UploadedPhoto = { id: number; url: string; publicId: string; width: number; height: number; uploadedBy: string; createdAt: string };

export class PhotoError extends Error {}

const FOLDER = "kurunduwatta";
const cloudName = () => process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
const apiKey = () => process.env.CLOUDINARY_API_KEY ?? "";
const apiSecret = () => process.env.CLOUDINARY_API_SECRET ?? "";
// CLOUDINARY_API_URL is only for local tests against a stand-in server.
const apiBase = () => `${process.env.CLOUDINARY_API_URL ?? "https://api.cloudinary.com"}/v1_1/${cloudName()}`;

export const uploadsConfigured = () => Boolean(cloudName() && apiKey() && apiSecret());

// Cloudinary's request signature: the parameters in order, then the secret, hashed with SHA-1.
function sign(params: Record<string, string | number>) {
  const text = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(text + apiSecret()).digest("hex");
}

// What the browser needs to upload one photo into our folder. Valid for about an hour.
export function signUpload() {
  if (!uploadsConfigured()) throw new PhotoError("Photo upload isn't set up yet. Add the Cloudinary settings in Vercel first.");
  const timestamp = Math.floor(Date.now() / 1000);
  return {
    uploadUrl: `${apiBase()}/image/upload`,
    apiKey: apiKey(),
    timestamp,
    folder: FOLDER,
    signature: sign({ folder: FOLDER, timestamp }),
  };
}

// Adds an uploaded photo to the list, after checking with Cloudinary that it really is ours.
export async function saveUpload(publicId: unknown, staffName: string): Promise<UploadedPhoto> {
  if (!uploadsConfigured()) throw new PhotoError("Photo upload isn't set up yet.");
  if (typeof publicId !== "string" || !publicId.startsWith(`${FOLDER}/`) || !/^[\w/-]{1,200}$/.test(publicId)) {
    throw new PhotoError("That upload couldn't be found. Please try again.");
  }
  const res = await fetch(`${apiBase()}/resources/image/upload/${publicId}`, {
    headers: { Authorization: `Basic ${Buffer.from(`${apiKey()}:${apiSecret()}`).toString("base64")}` },
    cache: "no-store",
  });
  if (!res.ok) throw new PhotoError("That upload couldn't be found. Please try again.");
  const info = (await res.json()) as { secure_url?: string; width?: number; height?: number };
  if (!info.secure_url?.startsWith("https://res.cloudinary.com/")) throw new PhotoError("That upload couldn't be found. Please try again.");

  const db = await getDb();
  const [row] = await db.query<UploadedPhoto>(
    `INSERT INTO uploaded_photos (url, public_id, width, height, uploaded_by) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (url) DO UPDATE SET uploaded_by = EXCLUDED.uploaded_by
     RETURNING ${COLUMNS}`,
    [info.secure_url, publicId, info.width ?? 0, info.height ?? 0, staffName],
  );
  return row;
}

const COLUMNS = `id, url, public_id AS "publicId", width, height, uploaded_by AS "uploadedBy", created_at::text AS "createdAt"`;

// Newest first. If the database can't be reached, there are simply no uploads to offer.
export async function listUploads(): Promise<UploadedPhoto[]> {
  // The local database (PGlite) can't be shared by parallel build workers.
  if (process.env.NEXT_PHASE === "phase-production-build" && !process.env.DATABASE_URL) return [];
  try {
    const db = await getDb();
    return await db.query<UploadedPhoto>(`SELECT ${COLUMNS} FROM uploaded_photos ORDER BY created_at DESC, id DESC`);
  } catch (error) {
    console.error("Loading uploaded photos failed", error);
    return [];
  }
}

// Removes a photo from the list and from Cloudinary. inUse: photos the website shows right now.
export async function deleteUpload(id: number, inUse: string[]) {
  const db = await getDb();
  const [photo] = await db.query<UploadedPhoto>(`SELECT ${COLUMNS} FROM uploaded_photos WHERE id = $1`, [id]);
  if (!photo) throw new PhotoError("That photo is already gone.");
  if (inUse.includes(photo.url)) throw new PhotoError("This photo is on the website right now. Choose another photo there first, then delete it.");

  if (uploadsConfigured()) {
    const timestamp = Math.floor(Date.now() / 1000);
    const body = new URLSearchParams({
      public_id: photo.publicId,
      timestamp: String(timestamp),
      api_key: apiKey(),
      signature: sign({ public_id: photo.publicId, timestamp }),
    });
    const res = await fetch(`${apiBase()}/image/destroy`, { method: "POST", body }).catch(() => null);
    // Still take it off the list if Cloudinary had a problem; it just stays stored there.
    if (!res?.ok) console.error("Deleting the photo on Cloudinary failed", photo.publicId);
  }
  await db.query("DELETE FROM uploaded_photos WHERE id = $1", [id]);
  return photo;
}
