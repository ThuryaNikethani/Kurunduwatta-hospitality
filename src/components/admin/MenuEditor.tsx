"use client";

import { useState } from "react";
import type { MenuSection } from "@/lib/content-store";
import type { MenuItem } from "@/lib/types";
import { PhotoPicker, Section, button, field, useSection, type Change } from "./ContentSection";
import { ListEditor, TextField } from "./HomepageEditor";
import { useAdminT } from "@/components/admin/AdminLanguage";

// The labels follow the staff language; the menu text staff type here stays in English.
// Fields aren't marked required: a closed section can't show the browser's warning, so the
// server's message (which names the section and dish) says what is missing instead.

type Props = { menu: MenuSection[]; images: string[]; change?: Change };

const MAX_SECTIONS = 40;
const MAX_DISHES = 40;
const blankDish: MenuItem = { name: "", description: "", image: "" };

export default function MenuEditor({ menu, images, change }: Props) {
  const state = useSection("menu", "menu");
  const { t } = useAdminT();
  const [sections, setSections] = useState(menu);
  const [open, setOpen] = useState<number | null>(null);

  const update = (i: number, section: MenuSection) => setSections(sections.map((s, j) => (j === i ? section : s)));
  const move = (i: number, by: number) => {
    const next = [...sections];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    setSections(next);
    if (open === i) setOpen(i + by);
    else if (open === i + by) setOpen(i);
  };
  const remove = (i: number) => {
    if (!window.confirm(t("Remove the section \"{name}\" and all its dishes?", { name: sections[i].category || t("New section") }))) return;
    setSections(sections.filter((_, j) => j !== i));
    setOpen(null);
  };
  const add = () => {
    setSections([...sections, { category: "", items: [{ ...blankDish }] }]);
    setOpen(sections.length);
  };

  return (
    <Section
      title={t("Restaurant menu")}
      intro={t(
        "The menu on the Dining page, section by section. Write a price in the description as \"USD 12.00\" and it is also added to the guest order list; add \"per person\" to charge it per person. Type the menu in English: new or changed text is translated into the website's other languages automatically (see Translations).",
      )}
      change={change}
      state={state}
      onSave={() => state.save(sections)}
    >
      <div className="space-y-3">
        {sections.map((section, i) => (
          <div key={i} className="border border-forest/10 bg-mist/40">
            <div className="flex flex-wrap items-center gap-3 p-4">
              <button
                type="button"
                onClick={() => setOpen(open === i ? null : i)}
                aria-expanded={open === i}
                className="flex flex-1 items-center gap-3 text-left"
              >
                <span aria-hidden className="text-muted">{open === i ? "▾" : "▸"}</span>
                <span className="font-display text-2xl">{section.category || t("New section")}</span>
                <span className="text-xs text-muted">{t("{count} dishes", { count: section.items.length })}</span>
              </button>
              <div className="flex gap-2">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className={`${button} border-forest/20`} aria-label={t("Move up")}>↑</button>
                <button type="button" disabled={i === sections.length - 1} onClick={() => move(i, 1)} className={`${button} border-forest/20`} aria-label={t("Move down")}>↓</button>
                <button
                  type="button"
                  disabled={sections.length <= 1}
                  onClick={() => remove(i)}
                  className={`${button} border-amber-deep/40 text-amber-deep hover:border-amber-deep`}
                >
                  {t("Remove")}
                </button>
              </div>
            </div>

            {open === i && (
              <div className="space-y-6 border-t border-forest/10 p-4">
                <div className="max-w-md">
                  <TextField label={t("Section name")} value={section.category} max={60} required={false} onChange={(category) => update(i, { ...section, category })} />
                </div>
                <ListEditor
                  items={section.items}
                  onChange={(items) => update(i, { ...section, items })}
                  min={1}
                  max={MAX_DISHES}
                  blank={blankDish}
                  addLabel={t("Add a dish")}
                  render={(dish, change) => (
                    <div className="grid flex-1 gap-4 lg:grid-cols-[1fr_2fr]">
                      <div className="space-y-4">
                        <TextField label={t("Dish or heading")} value={dish.name} max={100} required={false} onChange={(name) => change({ ...dish, name })} />
                        <PhotoPicker label={t("Photo")} value={dish.image ?? ""} images={images} optional onChange={(image) => change({ ...dish, image })} />
                      </div>
                      <label className="block">
                        <span className="eyebrow">{t("Description (optional)")}</span>
                        <textarea
                          value={dish.description}
                          onChange={(e) => change({ ...dish, description: e.target.value })}
                          className={`${field} min-h-28 resize-y`}
                          maxLength={600}
                        />
                      </label>
                    </div>
                  )}
                />
              </div>
            )}
          </div>
        ))}
        {sections.length < MAX_SECTIONS && (
          <button type="button" onClick={add} className={`${button} border-forest/30 hover:border-forest`}>
            + {t("Add a section")}
          </button>
        )}
      </div>
    </Section>
  );
}
