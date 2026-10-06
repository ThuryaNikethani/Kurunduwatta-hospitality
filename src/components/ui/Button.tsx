import Link from "next/link";

export default function Button({
  href,
  children,
  variant = "solid",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "solid" | "outline";
}) {
  const styles =
    variant === "solid"
      ? "bg-gold text-ink hover:bg-gold-light"
      : "border border-current hover:bg-white/10";

  return (
    <Link
      href={href}
      className={`inline-block px-8 py-3 text-sm uppercase tracking-[0.2em] transition-colors ${styles}`}
    >
      {children}
    </Link>
  );
}
