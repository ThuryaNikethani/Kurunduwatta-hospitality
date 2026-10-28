// Falling tea leaves drawn with plain CSS and SVG - shown when the 3D (WebGL) leaves can't run.
const leaves = [
  { left: 4, size: 34, duration: 17, delay: -2, tint: 0 },
  { left: 12, size: 22, duration: 13, delay: -9, tint: 1 },
  { left: 21, size: 40, duration: 21, delay: -14, tint: 2 },
  { left: 30, size: 26, duration: 15, delay: -5, tint: 1 },
  { left: 38, size: 30, duration: 19, delay: -11, tint: 0 },
  { left: 47, size: 20, duration: 12, delay: -3, tint: 2 },
  { left: 55, size: 36, duration: 18, delay: -16, tint: 1 },
  { left: 63, size: 24, duration: 14, delay: -7, tint: 0 },
  { left: 71, size: 42, duration: 22, delay: -12, tint: 2 },
  { left: 79, size: 28, duration: 16, delay: -1, tint: 1 },
  { left: 87, size: 32, duration: 20, delay: -8, tint: 0 },
  { left: 95, size: 22, duration: 13, delay: -15, tint: 2 },
];

const tints = [
  ["#7fa83a", "#3f6b1e"],
  ["#9cc04a", "#4f7d22"],
  ["#5e8a2c", "#2f5418"],
];

export default function LeafFall() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {leaves.map((leaf, i) => (
        <div
          key={i}
          className="leaf-fall absolute -top-[10%]"
          style={{ left: `${leaf.left}%`, animationDuration: `${leaf.duration}s`, animationDelay: `${leaf.delay}s` }}
        >
          <svg
            viewBox="0 0 40 80"
            className="leaf-sway block opacity-85"
            style={{ width: leaf.size, height: leaf.size * 2, animationDuration: `${leaf.duration / 3}s`, animationDelay: `${leaf.delay}s` }}
          >
            <defs>
              <linearGradient id={`leaf-${i}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor={tints[leaf.tint][0]} />
                <stop offset="1" stopColor={tints[leaf.tint][1]} />
              </linearGradient>
            </defs>
            <path d="M20 2 C34 18 36 50 20 78 C4 50 6 18 20 2 Z" fill={`url(#leaf-${i})`} />
            <path d="M20 6 L20 74" stroke="#2c4a14" strokeOpacity="0.5" strokeWidth="1" fill="none" />
          </svg>
        </div>
      ))}
    </div>
  );
}
