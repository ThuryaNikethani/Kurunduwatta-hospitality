import Link from "next/link";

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
    solid: "bg-amber text-forest hover:bg-amber-light",
    outline: "border border-current hover:bg-leaf hover:border-leaf hover:text-forest",
    dark: "bg-forest text-cream hover:bg-moss",
  }[variant];

  return (
    <Link
      href={href}
      className={`inline-block px-8 py-3 text-sm uppercase tracking-[0.2em] transition-colors ${styles}`}
    >
      {children}
    </Link>
  );
}
