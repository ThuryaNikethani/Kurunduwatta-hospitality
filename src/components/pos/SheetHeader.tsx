import Image from "next/image";

// Top of a printed bill or kitchen ticket: the company letterhead on A4, a few lines of
// text on an 80 mm receipt. The letterhead stays in English.
// check-translations: off
export default function SheetHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <header className="text-center">
      <div className="a4-only">
        <div className="flex items-start justify-between gap-3">
          <Image src="/images/forms/athukorala-group.png" alt="Athukorala Group" width={274} height={275} className="h-auto w-[70px] shrink-0 sm:w-[96px]" />
          <div className="pt-1">
            <p className="text-[15px] font-bold text-[#2e9a4c] sm:text-[19px]">ATHUKORALA GROUP (PVT) LTD</p>
            <p className="mt-1 text-[13px] font-bold text-[#1d5c32] sm:text-[16px]">KURUNDUWATTA VILLA</p>
            <p className="mt-1 text-[10px] text-[#444] sm:text-[11px]">Kurunduwatta No.01, Pitigala, Sri Lanka</p>
          </div>
          <Image src="/images/forms/kurunduwatta-villa.png" alt="Kurunduwatta Villa" width={277} height={275} className="h-auto w-[70px] shrink-0 sm:w-[96px]" />
        </div>
        <div className="mt-2 border-b border-[#2e9a4c]" />
      </div>
      <div className="receipt-only">
        <p className="font-bold">KURUNDUWATTA VILLA</p>
        <p className="text-[10px]">Kurunduwatta No.01, Pitigala, Sri Lanka</p>
      </div>
      <h2 className="mt-3 text-[17px] font-bold uppercase text-[#1d5c32]">{title}</h2>
      {sub && <p className="mt-0.5 text-[12px] text-[#444]">{sub}</p>}
    </header>
  );
}
