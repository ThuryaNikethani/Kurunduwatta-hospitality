// Stand-in for real photography until images are uploaded to Cloudinary.
export default function MediaPlaceholder({
  label,
  className = "aspect-[4/3]",
}: {
  label: string;
  className?: string;
}) {
  return (
    <div className={`leaf-pattern relative flex items-end overflow-hidden p-5 ${className}`}>
      <svg viewBox="0 0 100 100" className="absolute -right-6 -top-6 w-1/2 text-leaf/25" aria-hidden>
        <path d="M50 5 C85 30 85 70 50 95 C15 70 15 30 50 5 Z M50 5 L50 95" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <span className="relative text-xs uppercase tracking-[0.25em] text-cream/80">{label}</span>
    </div>
  );
}
