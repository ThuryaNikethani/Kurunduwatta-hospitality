import Link from "next/link";

// Quiet "Discover all … →" text link used under homepage sections.
export default function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2 text-[0.95rem] font-medium underline-offset-4 hover:underline">
      {children}
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 transition-transform rtl:-scale-x-100 group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <path d="M1 8h13m-5-5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}
