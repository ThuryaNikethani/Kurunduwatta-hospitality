export default function Container({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  // Default width is max-w-7xl; a max-w-* in className (e.g. max-w-3xl for text pages) replaces it
  const width = /(^|\s)max-w-/.test(className) ? "" : "max-w-7xl";
  return <div className={`mx-auto w-full ${width} px-4 md:px-8 ${className}`}>{children}</div>;
}
