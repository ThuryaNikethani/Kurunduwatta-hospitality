"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { ContentSection } from "@/lib/content-store";
import { useAdminT } from "@/components/admin/AdminLanguage";

export type Change = { updatedBy: string; updatedAt: string };
export type Changes = Partial<Record<ContentSection, Change>>;

export const field = "mt-2 w-full border-b border-forest/25 bg-transparent py-2 outline-none focus:border-leaf-deep";
export const button = "border px-3 py-2 text-[11px] uppercase tracking-[0.15em] transition-colors disabled:opacity-40";
const when = (iso: string, locale: string) => new Date(iso).toLocaleString(locale, { timeZone: "Asia/Colombo" });

// What each kind of section says when saved, restored or never changed (all in admin-si.ts)
const nounText = {
  prices: {
    saved: "Saved. The website shows the new prices now.",
    question: "Put this section back to the original prices? Your changes here will be lost.",
    restored: "Original prices restored.",
    original: "Using the original prices.",
  },
  homepage: {
    saved: "Saved. The website shows the new homepage now.",
    question: "Put this section back to the original homepage? Your changes here will be lost.",
    restored: "Original homepage restored.",
    original: "Using the original homepage.",
  },
  menu: {
    saved: "Saved. The website shows the new menu now.",
    question: "Put the menu back to the original? Your changes here will be lost.",
    restored: "Original menu restored.",
    original: "Using the original menu.",
  },
};
type Noun = keyof typeof nounText;

// Save / restore for one section of /admin/prices, /admin/homepage or /admin/menu, with its messages.
// noun: what the section holds, for the messages ("prices", "homepage", "menu").
export function useSection(section: ContentSection, noun: Noun = "prices") {
  const router = useRouter();
  const { t, messageT } = useAdminT();
  const words = nounText[noun];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function send(body: Record<string, unknown>, done: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/prices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, ...body }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ? messageT(data.error) : t("Couldn't save. Please try again."));
      setNotice(done);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Couldn't save."));
    }
    setBusy(false);
  }

  return {
    noun,
    busy,
    error,
    notice,
    save: (value: unknown) => send({ value }, t(words.saved)),
    restore: () => {
      if (window.confirm(t(words.question))) send({ restore: true }, t(words.restored));
    },
  };
}

export function Section({
  title,
  intro,
  change,
  state,
  onSave,
  children,
}: {
  title: string;
  intro: string;
  change?: Change;
  state: ReturnType<typeof useSection>;
  onSave: () => void;
  children: React.ReactNode;
}) {
  const { t, locale } = useAdminT();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
      className="border border-forest/10 bg-cream p-6"
    >
      <h2 className="font-display text-3xl">{title}</h2>
      <p className="mt-1 text-sm text-muted">{intro}</p>
      <p className="mt-1 text-xs text-muted">
        {change
          ? t("Last changed by {name} on {date}.", { name: change.updatedBy, date: when(change.updatedAt, locale) })
          : t(nounText[state.noun].original)}
      </p>
      <div className="mt-6">{children}</div>
      {state.error && <p role="alert" className="mt-4 text-xs text-amber-deep">{state.error}</p>}
      {state.notice && <p className="mt-4 text-xs text-leaf-deep">✓ {state.notice}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="submit" disabled={state.busy} className={`${button} border-forest bg-forest text-cream hover:bg-moss`}>
          {state.busy ? t("Saving…") : t("Save changes")}
        </button>
        {change && (
          <button type="button" disabled={state.busy} onClick={state.restore} className={`${button} border-forest/20 text-muted hover:border-forest/50`}>
            {t("Restore original")}
          </button>
        )}
      </div>
    </form>
  );
}

// "/images/gallery/tea-pluckers.jpg" -> "gallery / tea pluckers"; an upload -> "uploaded / <name>"
// (file names: left in English)
export const photoName = (src: string) =>
  src.startsWith("https://")
    ? `uploaded / ${src.split("/").pop()?.replace(/\.[a-z]+$/i, "")}`
    : src.replace(/^\/images\//, "").replace(/\.[a-z]+$/, "").replace(/\//g, " / ").replace(/-/g, " ");

async function photoApi(body: Record<string, unknown>) {
  const res = await fetch("/api/admin/photos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again."); // shown through messageT
  return data;
}

const MAX_UPLOAD = 10 * 1024 * 1024; // Cloudinary's free plan takes photos up to 10 MB

// Sends one photo straight to Cloudinary, then adds it to the website's photo list. Returns its address.
export async function uploadPhoto(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose a photo (JPG, PNG or WebP).");
  if (file.size > MAX_UPLOAD) throw new Error("Please choose a photo under 10 MB.");
  const signed = await photoApi({ action: "sign" });
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signed.apiKey);
  form.append("timestamp", String(signed.timestamp));
  form.append("folder", signed.folder);
  form.append("signature", signed.signature);
  const res = await fetch(signed.uploadUrl, { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.public_id) throw new Error(data.error?.message ?? "The upload didn't work. Please try again.");
  const saved = await photoApi({ action: "save", publicId: data.public_id });
  return saved.photo.url as string;
}

export const deletePhoto = (id: number) => photoApi({ action: "delete", id });

// Choose one of the website's photos, or upload a new one. optional: also offers "No photo".
export function PhotoPicker({
  label,
  value,
  images,
  onChange,
  optional = false,
}: {
  label: string;
  value: string;
  images: string[];
  onChange: (src: string) => void;
  optional?: boolean;
}) {
  const router = useRouter();
  const { t, messageT } = useAdminT();
  const [added, setAdded] = useState<string[]>([]); // uploaded here, until the page's list catches up
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const choices = [...added.filter((src) => !images.includes(src)), ...images];

  async function upload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await uploadPhoto(file);
      setAdded([url, ...added]);
      onChange(url);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? messageT(err.message) : t("The upload didn't work."));
    }
    setUploading(false);
  }

  return (
    <div>
      <div className="flex items-end gap-4">
        <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded bg-mist">
          {value && <Image src={value} alt="" fill sizes="96px" className="object-cover" />}
        </div>
        <label className="block flex-1">
          <span className="eyebrow">{label}</span>
          <select value={value} onChange={(e) => onChange(e.target.value)} className={field} required={!optional}>
            {optional && <option value="">{t("No photo")}</option>}
            {/* A new item (e.g. a new experience) starts without a photo */}
            {!optional && !value && (
              <option value="" disabled>
                {t("Choose a photo…")}
              </option>
            )}
            {choices.map((src) => (
              <option key={src} value={src}>{photoName(src)}</option>
            ))}
          </select>
        </label>
        <label className={`${button} shrink-0 cursor-pointer border-forest/30 hover:border-forest ${uploading ? "pointer-events-none opacity-40" : ""}`}>
          {uploading ? t("Uploading…") : t("Upload")}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={uploading}
            aria-label={t("Upload a new photo for {label}", { label })}
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-amber-deep">{error}</p>}
    </div>
  );
}
