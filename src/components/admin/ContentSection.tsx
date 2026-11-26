"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { ContentSection } from "@/lib/content-store";

export type Change = { updatedBy: string; updatedAt: string };
export type Changes = Partial<Record<ContentSection, Change>>;

export const field = "mt-2 w-full border-b border-forest/25 bg-transparent py-2 outline-none focus:border-leaf-deep";
export const button = "border px-3 py-2 text-[11px] uppercase tracking-[0.15em] transition-colors disabled:opacity-40";
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Colombo" });

// Save / restore for one section of /admin/prices or /admin/homepage, with its messages.
// noun: what the section holds, for the messages ("prices", "homepage").
export function useSection(section: ContentSection, noun = "prices") {
  const router = useRouter();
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
      if (!res.ok) throw new Error(data.error ?? "Couldn't save. Please try again.");
      setNotice(done);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save.");
    }
    setBusy(false);
  }

  return {
    noun,
    busy,
    error,
    notice,
    save: (value: unknown) => send({ value }, `Saved. The website shows the new ${noun} now.`),
    restore: () => {
      if (window.confirm(`Put this section back to the original ${noun}? Your changes here will be lost.`)) {
        send({ restore: true }, `Original ${noun} restored.`);
      }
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
        {change ? `Last changed by ${change.updatedBy} on ${when(change.updatedAt)}.` : `Using the original ${state.noun}.`}
      </p>
      <div className="mt-6">{children}</div>
      {state.error && <p role="alert" className="mt-4 text-xs text-amber-deep">{state.error}</p>}
      {state.notice && <p className="mt-4 text-xs text-leaf-deep">✓ {state.notice}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="submit" disabled={state.busy} className={`${button} border-forest bg-forest text-cream hover:bg-moss`}>
          {state.busy ? "Saving…" : "Save changes"}
        </button>
        {change && (
          <button type="button" disabled={state.busy} onClick={state.restore} className={`${button} border-forest/20 text-muted hover:border-forest/50`}>
            Restore original
          </button>
        )}
      </div>
    </form>
  );
}

// "/images/gallery/tea-pluckers.jpg" -> "gallery / tea pluckers"
const photoName = (src: string) => src.replace(/^\/images\//, "").replace(/\.[a-z]+$/, "").replace(/\//g, " / ").replace(/-/g, " ");

// Choose one of the photos already on the website. optional: also offers "No photo".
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
  return (
    <div className="flex items-end gap-4">
      <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded bg-mist">
        {value && <Image src={value} alt="" fill sizes="96px" className="object-cover" />}
      </div>
      <label className="block flex-1">
        <span className="eyebrow">{label}</span>
        <select value={value} onChange={(e) => onChange(e.target.value)} className={field} required={!optional}>
          {optional && <option value="">No photo</option>}
          {images.map((src) => (
            <option key={src} value={src}>{photoName(src)}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
