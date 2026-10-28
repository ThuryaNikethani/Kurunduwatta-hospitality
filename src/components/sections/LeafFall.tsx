// Falling tea leaves without WebGL: pictures of the real 3D leaves, moved with CSS.
// Shown when the 3D (WebGL) leaves can't run.
const leaves = [
  { left: 4, height: 58, duration: 17, delay: -2, leaf: 1 },
  { left: 12, height: 40, duration: 13, delay: -9, leaf: 5 },
  { left: 21, height: 66, duration: 21, delay: -14, leaf: 3 },
  { left: 30, height: 44, duration: 15, delay: -5, leaf: 7 },
  { left: 38, height: 52, duration: 19, delay: -11, leaf: 2 },
  { left: 47, height: 36, duration: 12, delay: -3, leaf: 8 },
  { left: 55, height: 60, duration: 18, delay: -16, leaf: 4 },
  { left: 63, height: 42, duration: 14, delay: -7, leaf: 6 },
  { left: 71, height: 70, duration: 22, delay: -12, leaf: 1 },
  { left: 79, height: 48, duration: 16, delay: -1, leaf: 3 },
  { left: 87, height: 56, duration: 20, delay: -8, leaf: 5 },
  { left: 95, height: 38, duration: 13, delay: -15, leaf: 2 },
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
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny decorative sprite */}
          <img
            src={`/images/leaves/tea-leaf-${leaf.leaf}.webp`}
            alt=""
            className="leaf-sway block w-auto max-w-none"
            style={{ height: leaf.height, animationDuration: `${leaf.duration / 3}s`, animationDelay: `${leaf.delay}s` }}
          />
        </div>
      ))}
    </div>
  );
}
