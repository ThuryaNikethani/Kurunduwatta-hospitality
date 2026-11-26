"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { UploadedPhoto } from "@/lib/photo-store";
import { button, deletePhoto, uploadPhoto } from "./ContentSection";

type Photo = UploadedPhoto & { inUse: boolean };

const when = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Colombo" });

export default function PhotoLibrary({ photos, configured }: { photos: Photo[]; configured: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    setNotice(null);
    const list = Array.from(files);
    let done = 0;
    for (const [i, file] of list.entries()) {
      setBusy(`Uploading ${i + 1} of ${list.length}…`);
      try {
        await uploadPhoto(file);
        done++;
      } catch (err) {
        setError(`${file.name}: ${err instanceof Error ? err.message : "The upload didn't work."}`);
      }
    }
    setBusy(null);
    if (done) setNotice(`${done} photo${done === 1 ? "" : "s"} uploaded. Choose ${done === 1 ? "it" : "them"} in Homepage or Prices & offers.`);
    router.refresh();
  }

  async function remove(photo: Photo) {
    if (!window.confirm("Delete this photo? It is removed from Cloudinary too.")) return;
    setBusy("Deleting…");
    setError(null);
    setNotice(null);
    try {
      await deletePhoto(photo.id);
      setNotice("Photo deleted.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete it.");
    }
    setBusy(null);
  }

  return (
    <div className="border border-forest/10 bg-cream p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-3xl">Your photos</h2>
        <label className={`${button} cursor-pointer border-forest bg-forest text-cream hover:bg-moss ${busy || !configured ? "pointer-events-none opacity-40" : ""}`}>
          {busy ?? "Upload photos"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            disabled={Boolean(busy) || !configured}
            aria-label="Upload photos"
            onChange={(e) => {
              upload(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <p className="mt-1 text-sm text-muted">JPG, PNG or WebP, up to 10 MB each. Wide photos (landscape) work best for the top of the homepage.</p>
      {!configured && (
        <p role="alert" className="mt-4 border-l-2 border-amber-deep bg-amber/10 px-4 py-3 text-sm">
          Photo upload isn&apos;t set up yet. Add NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in Vercel, then redeploy.
        </p>
      )}
      {error && <p role="alert" className="mt-4 text-xs text-amber-deep">{error}</p>}
      {notice && <p className="mt-4 text-xs text-leaf-deep">✓ {notice}</p>}

      {photos.length === 0 ? (
        <p className="mt-8 text-sm text-muted">No uploaded photos yet.</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((p) => (
            <figure key={p.id} className="overflow-hidden rounded-lg border border-forest/10 bg-mist/40">
              <div className="relative aspect-[4/3]">
                <Image src={p.url} alt="" fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw" className="object-cover" />
                {p.inUse && <span className="absolute left-2 top-2 rounded-full bg-leaf px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]">On the website</span>}
              </div>
              <figcaption className="flex items-center justify-between gap-2 p-3 text-xs text-muted">
                <span>
                  {p.uploadedBy} · {when(p.createdAt)}
                  {p.width > 0 && <span className="block">{p.width} × {p.height}</span>}
                </span>
                <button
                  type="button"
                  disabled={Boolean(busy) || p.inUse}
                  onClick={() => remove(p)}
                  title={p.inUse ? "Choose another photo where this one is used first" : undefined}
                  className={`${button} border-amber-deep/40 text-amber-deep hover:border-amber-deep`}
                >
                  Delete
                </button>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
