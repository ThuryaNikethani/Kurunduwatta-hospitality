"use client";

import { useAdminT } from "@/components/admin/AdminLanguage";

// Print the page's .print-area on A4 paper, or on an 80 mm receipt printer.
// For the receipt the page is made exactly as long as the receipt (no wasted paper).
const RECEIPT_WIDTH_MM = 72; // printable width of 80 mm paper
const MM = 96 / 25.4;

export function printSheet(size: "a4" | "receipt") {
  const html = document.documentElement;
  const area = document.querySelector<HTMLElement>(".print-area");
  let style: HTMLStyleElement | null = null;
  if (size === "receipt" && area) {
    html.classList.add("print-receipt");
    const { width, display } = area.style;
    area.style.width = `${RECEIPT_WIDTH_MM}mm`;
    if (getComputedStyle(area).display === "none") area.style.display = "block"; // a ticket that only shows when printed
    const heightMm = Math.ceil(area.scrollHeight / MM) + 10;
    area.style.width = width;
    area.style.display = display;
    style = document.createElement("style");
    style.textContent = `@page { size: 80mm ${heightMm}mm; margin: 4mm; }`;
    document.head.appendChild(style);
  }
  html.style.setProperty("--print-zoom", size === "receipt" ? "1" : "0.8");
  const cleanup = () => {
    html.classList.remove("print-receipt");
    html.style.removeProperty("--print-zoom");
    style?.remove();
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  window.print();
}

export default function PrintButtons({ label, onBeforePrint }: { label?: string; onBeforePrint?: () => void }) {
  const { t } = useAdminT();
  label ??= t("Print");
  const button = "border border-forest/30 px-4 py-2.5 text-xs uppercase tracking-[0.15em] hover:border-forest";
  const go = (size: "a4" | "receipt") => {
    onBeforePrint?.();
    // Let React draw anything onBeforePrint changed before printing
    setTimeout(() => printSheet(size), 50);
  };
  return (
    <span className="flex flex-wrap gap-2">
      <button type="button" onClick={() => go("a4")} className={button}>
        {label} (A4)
      </button>
      <button type="button" onClick={() => go("receipt")} className={button}>
        {label} ({t("receipt 80 mm")})
      </button>
    </span>
  );
}
