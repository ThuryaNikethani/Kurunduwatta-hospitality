// Stand-in for real photography until images are uploaded to Cloudinary.
export default function MediaPlaceholder({
  label,
  className = "aspect-[4/3]",
}: {
  label: string;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-center bg-stone text-sm uppercase tracking-widest text-muted ${className}`}>
      {label}
    </div>
  );
}
