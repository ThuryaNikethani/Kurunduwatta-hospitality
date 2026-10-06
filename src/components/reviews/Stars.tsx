// Read-only star rating.
export default function Stars({ rating, className = "text-base" }: { rating: number; className?: string }) {
  const rounded = Math.round(rating);
  return (
    <span className={`inline-flex gap-0.5 ${className}`} role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} aria-hidden className={n <= rounded ? "text-amber" : "text-forest/20"}>
          ★
        </span>
      ))}
    </span>
  );
}
