"use client";

// Prints the report (only the report sheet, with the letterhead - see .print-area in globals.css)
export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="border border-forest bg-forest px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-cream hover:bg-moss"
    >
      Print
    </button>
  );
}
