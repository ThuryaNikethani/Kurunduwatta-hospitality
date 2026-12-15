"use client";

import { useEffect } from "react";
import { useAdminT } from "@/components/admin/AdminLanguage";

// A4 with the 8 mm margins in globals.css, in CSS pixels (96 per inch)
const MM = 96 / 25.4;
const PAGE_W = (210 - 16) * MM;
const PAGE_H = (297 - 16) * MM;
const SIZES = [0.8, 0.74, 0.68, 0.62, 0.57, 0.52]; // the largest that fits wins
const SMALLEST = 0.52; // below this the text is too small to read; longer reports go onto a second page

// Picks how much to shrink the report so it fits on one A4 sheet: lays the sheet out at each
// size's printed width and measures how tall it is.
function fitToPage() {
  const area = document.querySelector<HTMLElement>(".print-area");
  if (!area) return;
  const { width, maxWidth } = area.style;
  let chosen = SMALLEST;
  for (const zoom of SIZES) {
    area.style.maxWidth = "none";
    area.style.width = `${PAGE_W / zoom}px`;
    if (area.scrollHeight * zoom * 1.03 <= PAGE_H) {
      chosen = zoom;
      break;
    }
  }
  area.style.width = width;
  area.style.maxWidth = maxWidth;
  document.documentElement.style.setProperty("--print-zoom", String(chosen));
}

// Prints the report (only the report sheet, with the letterhead - see .print-area in globals.css),
// shrunk to fit one A4 sheet where it can. Also works for Ctrl+P.
export default function PrintButton() {
  const { t } = useAdminT();
  useEffect(() => {
    window.addEventListener("beforeprint", fitToPage);
    return () => {
      window.removeEventListener("beforeprint", fitToPage);
      document.documentElement.style.removeProperty("--print-zoom");
    };
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="border border-forest bg-forest px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-cream hover:bg-moss"
    >
      {t("Print")}
    </button>
  );
}
