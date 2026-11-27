// Charts for the admin reports: plain SVG / HTML, so they render on the server and print
// cleanly. Every mark has a hover tooltip (<title>), and every report also shows the
// numbers in a table.
//
// Colours: the validated categorical palette, assigned to an entity in a fixed order and
// never by rank. Text always uses the ink colours, never a series colour.

// No red or blue: green, amber, brown, pink, olive, purple, orange (checked for colour blindness)
export const seriesColors = ["#1f8a4c", "#eda100", "#a0612a", "#e87ba4", "#9a9b1c", "#9b4fb5", "#e07b20"];
export const ink = { primary: "#0b0b0b", secondary: "#52514e", muted: "#898781", grid: "#e1e0d9", axis: "#c3c2b7", surface: "#ffffff" };
const meterTrack = "#d3ead9";

export const usd = (cents: number) => `USD ${Math.round(cents / 100).toLocaleString("en-US")}`;
export const pct = (ratio: number) => `${Math.round(ratio * 100)}%`;
const compact = (n: number) => (n >= 10_000 ? `${Math.round(n / 1000)}K` : n.toLocaleString("en-US"));

// Clean axis ticks: 0 and 3-5 round steps up to the first step above the maximum
function ticks(max: number) {
  if (max <= 0) return [0, 1];
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = 0; v < max + step * 0.999; v += step) out.push(Math.round(v * 100) / 100);
  return out;
}

// A column with a 4px rounded top and a square base
function column(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

type Column = { label: string; value: number; tip: string };

// Columns over time (one series). Labels only on the highest column and the highlighted one.
export function ColumnChart({
  data,
  format = compact,
  height = 220,
  highlight,
  color = seriesColors[0],
  title,
  yMax: fixedMax,
}: {
  data: Column[];
  format?: (n: number) => string;
  height?: number;
  highlight?: number; // index of the column to label (e.g. the current month)
  color?: string;
  title: string;
  yMax?: number; // fixed top of the axis, e.g. 8 rooms
}) {
  const W = 640;
  const left = 44;
  const right = 8;
  const top = 22;
  const bottom = 26;
  const plotH = height - top - bottom;
  const max = Math.max(...data.map((d) => d.value), 0);
  const t = fixedMax ? ticks(fixedMax).filter((v) => v <= fixedMax) : ticks(max);
  if (fixedMax && t[t.length - 1] !== fixedMax) t.push(fixedMax);
  const yMax = t[t.length - 1] || 1;
  const band = (W - left - right) / Math.max(data.length, 1);
  const barW = Math.max(2, Math.min(24, band - 2));
  const y = (v: number) => top + plotH - (v / yMax) * plotH;
  const labelEvery = data.length > 12 ? Math.ceil(data.length / 10) : 1;
  const maxIndex = data.findIndex((d) => d.value === max && max > 0);

  return (
    <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={title} className="h-auto max-h-[260px] w-full" style={{ fontFamily: "inherit" }}>
      {t.map((v) => (
        <g key={v}>
          <line x1={left} x2={W - right} y1={y(v)} y2={y(v)} stroke={v === 0 ? ink.axis : ink.grid} strokeWidth={1} />
          <text x={left - 6} y={y(v) + 4} textAnchor="end" fontSize={11} fill={ink.muted}>
            {format(v)}
          </text>
        </g>
      ))}
      {data.map((d, i) => {
        const cx = left + band * i + band / 2;
        const h = (d.value / yMax) * plotH;
        const showValue = i === maxIndex || i === highlight;
        return (
          <g key={d.label + i}>
            {/* Hover target: the whole band, taller than the column */}
            <rect x={left + band * i} y={top} width={band} height={plotH} fill="transparent">
              <title>{d.tip}</title>
            </rect>
            {d.value > 0 && (
              <path d={column(cx - barW / 2, y(d.value), barW, h)} fill={color} pointerEvents="none" />
            )}
            {showValue && d.value > 0 && (
              <text x={cx} y={y(d.value) - 6} textAnchor="middle" fontSize={11} fontWeight={600} fill={ink.primary} pointerEvents="none">
                {format(d.value)}
              </text>
            )}
            {i % labelEvery === 0 && (
              <text x={cx} y={height - 8} textAnchor="middle" fontSize={11} fill={ink.muted} pointerEvents="none">
                {d.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

type BarItem = { label: string; value: number; display: string; color?: string };

// Ranked horizontal bars: a name, a bar and a figure per row, bars on one baseline.
export function BarList({ items, title }: { items: BarItem[]; title: string }) {
  const max = Math.max(...items.map((i) => i.value), 0) || 1;
  return (
    <ul aria-label={title} className="space-y-2.5">
      {items.map((item) => (
        <li key={item.label} title={`${item.label}: ${item.display}`} className="grid grid-cols-[minmax(7rem,10rem)_1fr_auto] items-center gap-3 text-sm">
          <span className="flex items-center gap-2 truncate" style={{ color: ink.secondary }}>
            {item.color && <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: item.color }} />}
            {item.label}
          </span>
          <span className="h-3 rounded-r" style={{ background: ink.grid + "80" }}>
            {item.value > 0 && (
              <span className="block h-3 rounded-r" style={{ width: `${Math.max(1, (item.value / max) * 100)}%`, background: item.color ?? seriesColors[0] }} />
            )}
          </span>
          <span className="text-right font-semibold tabular-nums" style={{ color: ink.primary }}>
            {item.display}
          </span>
        </li>
      ))}
    </ul>
  );
}

type Part = { label: string; value: number; color: string; display: string };

// Donut (pie) for one whole split into a few parts, with a legend giving every part's
// name, amount and share. Slices are separated by a 2px gap in the surface colour.
export function Donut({ parts, title, centerValue, centerLabel }: { parts: Part[]; title: string; centerValue: string; centerLabel: string }) {
  const total = parts.reduce((n, p) => n + p.value, 0);
  const R = 70;
  const r = 46;
  const C = 80;
  let angle = -Math.PI / 2;
  const slices = parts
    .filter((p) => p.value > 0)
    .map((p) => {
      const a0 = angle;
      const a1 = angle + (p.value / total) * Math.PI * 2;
      angle = a1;
      return { ...p, a0, a1 };
    });
  const point = (rad: number, a: number) => `${C + rad * Math.cos(a)},${C + rad * Math.sin(a)}`;
  const arc = (a0: number, a1: number) => {
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M${point(R, a0)} A${R},${R} 0 ${large} 1 ${point(R, a1)} L${point(r, a1)} A${r},${r} 0 ${large} 0 ${point(r, a0)} Z`;
  };

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <svg viewBox="0 0 160 160" role="img" aria-label={title} className="h-40 w-40 shrink-0">
        {total === 0 ? (
          <circle cx={C} cy={C} r={(R + r) / 2} fill="none" stroke={ink.grid} strokeWidth={R - r} />
        ) : slices.length === 1 ? (
          <circle cx={C} cy={C} r={(R + r) / 2} fill="none" stroke={slices[0].color} strokeWidth={R - r}>
            <title>{`${slices[0].label}: ${slices[0].display} (100%)`}</title>
          </circle>
        ) : (
          slices.map((s) => (
            <path key={s.label} d={arc(s.a0, s.a1)} fill={s.color} stroke={ink.surface} strokeWidth={2} strokeLinejoin="round">
              <title>{`${s.label}: ${s.display} (${pct(s.value / total)})`}</title>
            </path>
          ))
        )}
        <text x={C} y={C + 2} textAnchor="middle" fontSize={20} fontWeight={600} fill={ink.primary}>
          {centerValue}
        </text>
        <text x={C} y={C + 20} textAnchor="middle" fontSize={10} fill={ink.muted}>
          {centerLabel}
        </text>
      </svg>
      <ul className="w-full space-y-2 text-sm">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span aria-hidden className="h-3 w-3 shrink-0 rounded-sm" style={{ background: p.color }} />
            <span className="flex-1" style={{ color: ink.secondary }}>
              {p.label}
            </span>
            <span className="font-semibold tabular-nums" style={{ color: ink.primary }}>
              {p.display}
            </span>
            <span className="w-11 text-right tabular-nums" style={{ color: ink.muted }}>
              {total ? pct(p.value / total) : "0%"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// One ratio against its limit, e.g. rooms in use out of 8
export function Meter({ value, max, label, display }: { value: number; max: number; label: string; display: string }) {
  const share = max ? Math.min(1, value / max) : 0;
  return (
    <div title={`${label}: ${display}`}>
      <div className="flex items-baseline justify-between text-sm">
        <span style={{ color: ink.secondary }}>{label}</span>
        <span className="font-semibold tabular-nums" style={{ color: ink.primary }}>
          {display}
        </span>
      </div>
      <div className="mt-2 h-3 rounded-full" style={{ background: meterTrack }}>
        {share > 0 && <div className="h-3 rounded-full" style={{ width: `${share * 100}%`, background: seriesColors[0] }} />}
      </div>
    </div>
  );
}

// A headline number
export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="border border-forest/10 bg-white p-4 print:break-inside-avoid">
      <p className="text-xs" style={{ color: ink.secondary }}>
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold tabular-nums" style={{ color: ink.primary }}>
        {value}
      </p>
      {sub && (
        <p className="mt-0.5 text-xs" style={{ color: ink.muted }}>
          {sub}
        </p>
      )}
    </div>
  );
}
