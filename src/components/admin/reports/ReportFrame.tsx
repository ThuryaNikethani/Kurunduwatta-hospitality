import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import PrintButton from "./PrintButton";
import { currencyNote, type CurrencyChoice } from "@/lib/currency";
import { getAdminI18n } from "@/lib/i18n/admin-server";

// The page around every report: admin menu and controls on screen, and the report sheet
// with the company letterhead (the same header as the guest check-in form) that prints.
// Report text follows the staff member's language; the company letterhead stays in English.

// check-translations: off
export function Letterhead({ title, period, note }: { title: string; period: string; note?: string }) {
  return (
    <header>
      <div className="flex items-start justify-between gap-3">
        <Image src="/images/forms/athukorala-group.png" alt="Athukorala Group" width={274} height={275} className="h-auto w-[80px] shrink-0 sm:w-[120px]" />
        <div className="pt-1 text-center sm:pt-2">
          <p className="text-[15px] font-bold text-[#2e9a4c] sm:text-[21px]">ATHUKORALA GROUP (PVT) LTD</p>
          <p className="mt-1 text-[13px] font-bold text-[#1d5c32] sm:text-[17px]">KURUNDUWATTA VILLA</p>
          <p className="mt-1 text-[10px] text-[#444] sm:text-[11px]">Kurunduwatta No.01, Pitigala, Sri Lanka</p>
          <h2 className="mt-1.5 text-[17px] font-bold uppercase text-[#2e9a4c] sm:text-[24px]">{title}</h2>
          <p className="mt-0.5 text-[12px] font-semibold text-[#444] sm:text-[13px]">{period}</p>
          {note && <p className="mt-0.5 text-[10px] text-[#52514e] sm:text-[11px]">{note}</p>}
        </div>
        <Image src="/images/forms/kurunduwatta-villa.png" alt="Kurunduwatta Villa - Tea garden hotel" width={277} height={275} className="h-auto w-[80px] shrink-0 sm:w-[120px]" />
      </div>
      <div className="mt-2 border-b border-[#2e9a4c]" />
      <div className="mx-auto mt-2.5 w-[170px] border-b border-[#2e9a4c]" />
    </header>
  );
}

// check-translations: on
// A titled block inside the report, kept on one printed page where possible
export function Section({ title, note, children, className = "" }: { title: string; note?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`border border-forest/10 bg-white p-5 print:break-inside-avoid ${className}`}>
      <h3 className="text-base font-semibold text-[#1d5c32]">{title}</h3>
      {note && <p className="mt-0.5 text-xs text-[#52514e]">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export async function Table({ head, rows, empty, align = [] }: { head: string[]; rows: React.ReactNode[][]; empty?: string; align?: ("left" | "right")[] }) {
  if (!rows.length) return <p className="text-sm text-[#52514e]">{empty ?? (await getAdminI18n()).t("Nothing to show.")}</p>;
  return (
    <div className="overflow-x-auto print:overflow-visible">
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className="border-b border-[#c3c2b7] text-left text-[11px] uppercase tracking-[0.08em] text-[#52514e]">
            {head.map((h, i) => (
              <th key={h} className={`px-2 py-2 font-semibold ${align[i] === "right" ? "text-right" : ""}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-[#e1e0d9] align-top print:break-inside-avoid">
              {r.map((c, j) => (
                <td key={j} className={`px-2 py-2 ${align[j] === "right" ? "whitespace-nowrap text-right tabular-nums" : ""}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Space at the end of the printed report for the officer to write their name, sign and date it
async function SignOff() {
  const { t } = await getAdminI18n();
  return (
    <div className="mt-8 break-inside-avoid">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#52514e]">{t("Checked by")}</p>
      <div className="mt-2 grid grid-cols-3 gap-6 sm:gap-10">
        {[t("Officer's name"), t("Signature"), t("Date")].map((label) => (
          <div key={label}>
            <div className="h-10 border-b border-[#52514e]" />
            <p className="mt-1 text-[11px] text-[#52514e]">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function ReportFrame({
  title,
  period,
  controls,
  csvHref,
  printedBy,
  currency,
  children,
}: {
  title: string;
  period: string;
  controls: React.ReactNode;
  csvHref: string;
  printedBy: string;
  currency?: CurrencyChoice; // reports with amounts: shown in USD or LKR
  children: React.ReactNode;
}) {
  const { t, messageT, locale } = await getAdminI18n();
  const printedAt = new Date().toLocaleString(locale, { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });
  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{title}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">{period}</p>

        <div className="mb-6 flex flex-wrap items-end gap-3 print:hidden">
          <Link href="/admin/reports" className="border border-forest/20 px-4 py-2.5 text-xs uppercase tracking-[0.2em] text-muted hover:border-forest/50">
            ← {t("All reports")}
          </Link>
          {controls}
          <span className="flex-1" />
          <a href={csvHref} className="border border-forest/30 px-5 py-2.5 text-xs uppercase tracking-[0.2em] hover:border-forest">
            {t("Download CSV")}
          </a>
          <PrintButton />
        </div>

        <div className="print-area mx-auto max-w-[1000px] bg-white px-5 py-6 text-[#0b0b0b] shadow-sm sm:px-8 print:max-w-none print:p-0 print:shadow-none">
          <Letterhead title={title} period={period} note={currency?.currency === "LKR" ? messageT(currencyNote(currency)) : undefined} />
          <div className="mt-6 space-y-5">{children}</div>
          <SignOff />
          <p className="mt-6 border-t border-[#e1e0d9] pt-3 text-[11px] text-[#898781]">
            {t("Printed {date} by {name} · Kurunduwatta Villa booking system", { date: printedAt, name: printedBy })}
            {currency ? ` · ${messageT(currencyNote(currency))}` : ""}
          </p>
        </div>
      </Container>
    </section>
  );
}

// Date / month pickers: a plain GET form, so the chosen period is in the address and can be bookmarked
export async function PeriodForm({ children }: { children: React.ReactNode }) {
  const { t } = await getAdminI18n();
  return (
    <form method="get" className="flex flex-wrap items-end gap-3">
      {children}
      <button type="submit" className="bg-amber px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-forest hover:bg-amber-light">
        {t("Show")}
      </button>
    </form>
  );
}

export const fieldClass = "mt-1 block border border-forest/20 bg-white px-3 py-2 text-sm";

// Currency for a report: US dollars, or rupees at the day's rate (staff can type another rate)
export async function CurrencyFields({ choice }: { choice: CurrencyChoice }) {
  const { t } = await getAdminI18n();
  return (
    <>
      <label className="text-xs uppercase tracking-[0.15em] text-muted">
        {t("Currency")}
        <select name="currency" defaultValue={choice.currency === "LKR" || choice.missingRate ? "LKR" : "USD"} className={fieldClass}>
          <option value="USD">USD</option>
          <option value="LKR">{t("LKR (Sri Lankan rupees)")}</option>
        </select>
      </label>
      <label className="text-xs uppercase tracking-[0.15em] text-muted">
        {t("LKR for USD 1")}
        <input
          type="number"
          name="rate"
          min={50}
          max={5000}
          step="0.01"
          defaultValue={choice.rate ? choice.rate.toFixed(2) : ""}
          placeholder={t("e.g. 300.00")}
          className={`${fieldClass} w-32`}
        />
        <span className="mt-1 block normal-case tracking-normal">{choice.live ? t("Today: {rate}", { rate: choice.live.rate.toFixed(2) }) : t("Today's rate unavailable - type one")}</span>
      </label>
    </>
  );
}

// Adds the currency to a CSV download link
export const currencyQuery = (choice: CurrencyChoice) => (choice.currency === "LKR" ? `&currency=LKR&rate=${choice.rate.toFixed(2)}` : "");
