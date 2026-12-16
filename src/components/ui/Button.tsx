import Link from "next/link";

// Call-to-action: rounded pill with the arrow in a small circle on the right.
export default function Button({
  href,
  children,
  variant = "solid",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "solid" | "outline" | "dark";
}) {
  const styles = {
    solid: ["bg-amber text-forest hover:bg-amber-light", "bg-forest text-amber"],
    outline: ["border border-current hover:bg-leaf hover:border-leaf hover:text-forest", "border border-current"],
    dark: ["bg-forest text-cream hover:bg-moss", "bg-cream text-forest"],
  }[variant];

  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-4 rounded-full py-2 pe-2 ps-6 text-[0.95rem] font-medium transition-colors ${styles[0]}`}
    >
      {children}
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${styles[1]}`}>
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 transition-transform rtl:-scale-x-100 group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <path d="M1 8h13m-5-5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </Link>
  );
}
