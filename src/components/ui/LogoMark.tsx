// The logo's square motif (lime | 4 amber | lime), drawn in CSS so it works on dark backgrounds.
export default function LogoMark({ className = "h-8" }: { className?: string }) {
  return (
    <span className={`inline-grid aspect-[2/1] grid-cols-[1fr_1fr_1fr] gap-[6%] ${className}`} aria-hidden>
      <span className="bg-leaf" />
      <span className="grid grid-cols-2 grid-rows-2 gap-[12%]">
        <span className="bg-amber" />
        <span className="bg-amber" />
        <span className="bg-amber" />
        <span className="bg-amber" />
      </span>
      <span className="bg-leaf" />
    </span>
  );
}
