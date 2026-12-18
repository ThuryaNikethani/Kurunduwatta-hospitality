"use client";

import { useState } from "react";
import { heroPositions, homeHeadingKeys, type HomeContent, type HomeHeading } from "@/lib/types";
import { PhotoPicker, Section, button, field, useSection, type Change } from "./ContentSection";
import { useAdminT } from "@/components/admin/AdminLanguage";

// The labels follow the staff language; the website text staff type here stays in English.

type Props = { content: HomeContent; images: string[]; change?: Change };

const headingNames: Record<(typeof homeHeadingKeys)[number], string> = {
  stays: "Rooms & cottages row",
  experiences: "Experiences tiles",
  gallery: "Gallery row",
  offers: "Offers row",
  reviews: "Guest reviews",
  location: "Location",
};

const group = "border-t border-forest/10 pt-6";
const groupTitle = "font-display text-2xl";

export default function HomepageEditor({ content, images, change }: Props) {
  const state = useSection("homepage", "homepage");
  const { t } = useAdminT();
  const [c, setC] = useState(content);
  const set = <K extends keyof HomeContent>(key: K, value: HomeContent[K]) => setC({ ...c, [key]: value });

  return (
    <Section
      title={t("Homepage")}
      intro={t(
        "Text and photos on the homepage, top to bottom. In the two big titles, put *asterisks* around words to show them in italic colour. Rooms, experiences, offers and reviews themselves are edited in Prices & offers and Reviews.",
      )}
      change={change}
      state={state}
      onSave={() => state.save(c)}
    >
      <div className="space-y-8">
        <div className="space-y-5">
          <h3 className={groupTitle}>{t("Top of the page")}</h3>
          <Heading value={c.hero} onChange={(v) => set("hero", { ...c.hero, ...v })} titleHint="e.g. Wake up in the heart of a *tea garden*" /> {/* check-translations: ignore (an English example of website text) */}
          <PhotoPicker label={t("Background photo")} value={c.hero.photo} images={images} onChange={(photo) => set("hero", { ...c.hero, photo })} />
          <label className="block max-w-md">
            <span className="eyebrow">{t("Part of the photo to keep in view")}</span>
            <select value={c.hero.photoPosition} onChange={(e) => set("hero", { ...c.hero, photoPosition: e.target.value })} className={field}>
              {heroPositions.map((p) => (
                <option key={p.value} value={p.value}>{t(p.label)}</option>
              ))}
            </select>
          </label>
        </div>

        <div className={`${group} space-y-5`}>
          <h3 className={groupTitle}>{t("Welcome")}</h3>
          <Heading value={c.intro} onChange={(intro) => set("intro", intro)} />
          <p className="text-sm text-muted">{t("The numbers below the welcome text (also on the Our Story page):")}</p>
          <ListEditor
            items={c.stats}
            onChange={(stats) => set("stats", stats)}
            min={2}
            max={8}
            blank={{ value: "", label: "" }}
            addLabel={t("Add a number")}
            render={(s, update) => (
              <div className="grid flex-1 gap-4 sm:grid-cols-[8rem_1fr]">
                <TextField label={t("Number")} value={s.value} max={12} onChange={(value) => update({ ...s, value })} />
                <TextField label={t("Words under it")} value={s.label} max={60} onChange={(label) => update({ ...s, label })} />
              </div>
            )}
          />
        </div>

        <div className={`${group} space-y-5`}>
          <h3 className={groupTitle}>{t("Facilities strip")}</h3>
          <TextField label={t("Small title")} value={c.facilitiesTitle} max={60} required={false} onChange={(v) => set("facilitiesTitle", v)} />
          <ListEditor
            items={c.facilities}
            onChange={(facilities) => set("facilities", facilities)}
            min={1}
            max={12}
            blank={{ title: "", text: "" }}
            addLabel={t("Add a facility")}
            render={(f, update) => (
              <div className="grid flex-1 gap-4 sm:grid-cols-2">
                <TextField label={t("Facility")} value={f.title} max={40} onChange={(title) => update({ ...f, title })} />
                <TextField label={t("Short line")} value={f.text} max={60} required={false} onChange={(text) => update({ ...f, text })} />
              </div>
            )}
          />
        </div>

        <div className={`${group} space-y-5`}>
          <h3 className={groupTitle}>{t("Section titles")}</h3>
          <div className="grid gap-6 md:grid-cols-2">
            {homeHeadingKeys.map((key) => (
              <div key={key} className="border border-forest/10 p-4">
                <p className="font-medium">{t(headingNames[key])}</p>
                <Heading value={c.headings[key]} onChange={(v) => set("headings", { ...c.headings, [key]: v })} />
              </div>
            ))}
          </div>
        </div>

        <div className={`${group} space-y-5`}>
          <h3 className={groupTitle}>{t("Dining & Wellness tiles")}</h3>
          <div className="grid gap-6 md:grid-cols-2">
            {c.highlights.map((h, i) => (
              <div key={i} className="space-y-4 border border-forest/10 p-4">
                <p className="font-medium">{i === 0 ? t("Links to the Dining page") : t("Links to the Wellness page")}</p>
                <TextField label={t("Title")} value={h.title} max={40} onChange={(title) => set("highlights", c.highlights.map((x, j) => (j === i ? { ...x, title } : x)))} />
                <TextField label={t("Line under it")} value={h.line} max={80} required={false} onChange={(line) => set("highlights", c.highlights.map((x, j) => (j === i ? { ...x, line } : x)))} />
                <PhotoPicker label={t("Photo")} value={h.photo} images={images} onChange={(photo) => set("highlights", c.highlights.map((x, j) => (j === i ? { ...x, photo } : x)))} />
              </div>
            ))}
          </div>
        </div>

        <div className={`${group} space-y-5`}>
          <h3 className={groupTitle}>{t("Gallery row")}</h3>
          <ListEditor
            items={c.galleryPhotos}
            onChange={(galleryPhotos) => set("galleryPhotos", galleryPhotos)}
            min={3}
            max={12}
            blank={{ label: "", src: images[0] }}
            addLabel={t("Add a photo")}
            render={(g, update) => (
              <div className="grid flex-1 gap-4 sm:grid-cols-2">
                <TextField label={t("Photo name (read out to blind visitors)")} value={g.label} max={60} onChange={(label) => update({ ...g, label })} />
                <PhotoPicker label={t("Photo")} value={g.src} images={images} onChange={(src) => update({ ...g, src })} />
              </div>
            )}
          />
        </div>

        <div className={`${group} space-y-5`}>
          <h3 className={groupTitle}>{t("Travel times")}</h3>
          <p className="text-sm text-muted">{t("Also shown on the Location page.")}</p>
          <ListEditor
            items={c.travelTimes}
            onChange={(travelTimes) => set("travelTimes", travelTimes)}
            min={1}
            max={8}
            blank={{ from: "", time: "" }}
            addLabel={t("Add a place")}
            render={(place, update) => (
              <div className="grid flex-1 gap-4 sm:grid-cols-2">
                <TextField label={t("From")} value={place.from} max={60} onChange={(from) => update({ ...place, from })} />
                <TextField label={t("Distance and time")} value={place.time} max={60} onChange={(time) => update({ ...place, time })} />
              </div>
            )}
          />
        </div>

        <div className={`${group} space-y-5`}>
          <h3 className={groupTitle}>{t("Closing banner")}</h3>
          <p className="text-sm text-muted">{t("Also at the bottom of the Stay, Experiences, Dining, Wellness and Our Story pages.")}</p>
          <Heading value={c.closing} onChange={(v) => set("closing", { ...c.closing, ...v })} />
          <TextField label={t("Text")} value={c.closing.text} max={200} required={false} onChange={(text) => set("closing", { ...c.closing, text })} />
        </div>
      </div>
    </Section>
  );
}

export function TextField({ label, value, onChange, max, required = true }: { label: string; value: string; onChange: (v: string) => void; max: number; required?: boolean }) {
  return (
    <label className="block">
      <span className="eyebrow">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} className={field} maxLength={max} required={required} />
    </label>
  );
}

function Heading({ value, onChange, titleHint }: { value: HomeHeading; onChange: (v: HomeHeading) => void; titleHint?: string }) {
  const { t } = useAdminT();
  return (
    <div className="mt-2 grid gap-4 md:grid-cols-[1fr_2fr]">
      <TextField label={t("Small title above")} value={value.eyebrow} max={60} required={false} onChange={(eyebrow) => onChange({ ...value, eyebrow })} />
      <TextField label={titleHint ? `${t("Title")} (${titleHint})` : t("Title")} value={value.title} max={120} onChange={(title) => onChange({ ...value, title })} />
    </div>
  );
}

// A list that can be added to, removed from and reordered (also used by the menu editor).
export function ListEditor<T>({
  items,
  onChange,
  min,
  max,
  blank,
  addLabel,
  render,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  min: number;
  max: number;
  blank: T;
  addLabel: string;
  render: (item: T, update: (item: T) => void) => React.ReactNode;
}) {
  const { t } = useAdminT();
  const move = (i: number, by: number) => {
    const next = [...items];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-4">
      {items.map((item, i) => (
        <div key={i} className="flex flex-wrap items-end gap-3 border-b border-forest/10 pb-4">
          {render(item, (updated) => onChange(items.map((x, j) => (j === i ? updated : x))))}
          <div className="flex gap-2">
            <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className={`${button} border-forest/20`} aria-label={t("Move up")}>↑</button>
            <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)} className={`${button} border-forest/20`} aria-label={t("Move down")}>↓</button>
            <button
              type="button"
              disabled={items.length <= min}
              onClick={() => onChange(items.filter((_, j) => j !== i))}
              className={`${button} border-amber-deep/40 text-amber-deep hover:border-amber-deep`}
            >
              {t("Remove")}
            </button>
          </div>
        </div>
      ))}
      {items.length < max && (
        <button type="button" onClick={() => onChange([...items, blank])} className={`${button} border-forest/30 hover:border-forest`}>
          + {addLabel}
        </button>
      )}
    </div>
  );
}
