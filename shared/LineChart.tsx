import { useId, useMemo, useRef, useState } from 'react';

export interface Point { x: number; y: number; label?: string }

/**
 * A single-series line chart: the latest value and the change since the first one above it, a lit
 * line over a soft fill, and the value of the nearest point under the finger or pointer (it takes
 * the place of the latest value). The title names the series, so no legend is needed.
 */
export function LineChart({ points, raw, format, invert = false, plain = false, height = 180, ariaLabel }: {
  points: Point[]; // x = time in ms
  raw?: Point[]; // the readings behind the line, as quiet dots (body weight)
  format: (y: number) => string;
  invert?: boolean; // lower is better (e.g. run times): the axis grows downward
  plain?: boolean; // no change in % (where up is neither good nor bad)
  height?: number;
  ariaLabel: string;
}) {
  const box = useRef<SVGSVGElement>(null);
  const fill = useId();
  const [hover, setHover] = useState<number | null>(null);
  const W = 360; // close to a phone's width, so text and marks render near their real size
  const H = height;
  // Room for the longest label on the left ("4.58 km"), and for the lit ring on the right.
  const pad = { l: 16 + 6.2 * Math.max(3, ...points.map((p) => format(p.y).length)), r: 12, t: 12, b: 24 };

  const geo = useMemo(() => {
    const xs = points.map((p) => p.x);
    const ys = [...points, ...(raw ?? [])].map((p) => p.y);
    let y0 = Math.min(...ys);
    let y1 = Math.max(...ys);
    if (y0 === y1) { y0 -= 1; y1 += 1; }
    const span = y1 - y0;
    y0 -= span * 0.1;
    y1 += span * 0.1;
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs) === x0 ? x0 + 1 : Math.max(...xs);
    const sx = (x: number) => pad.l + ((x - x0) / (x1 - x0)) * (W - pad.l - pad.r);
    const sy = (y: number) => {
      const f = (y - y0) / (y1 - y0);
      return invert ? pad.t + f * (H - pad.t - pad.b) : H - pad.b - f * (H - pad.t - pad.b);
    };
    const ticks = [0, 0.5, 1].map((f) => y0 + f * (y1 - y0));
    return { sx, sy, ticks, x0, x1 };
  }, [points, raw, H, invert, pad.l, pad.r, pad.t, pad.b]);

  if (points.length === 0) return null;
  const { sx, sy, ticks, x0, x1 } = geo;
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
  const date = (ms: number) => new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  const pick = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const x = ((clientX - r.left) / r.width) * W;
    let best = 0;
    for (let i = 1; i < points.length; i++) if (Math.abs(sx(points[i].x) - x) < Math.abs(sx(points[best].x) - x)) best = i;
    setHover(best);
  };
  const h = hover != null ? points[hover] : null;
  const lastAt = points.length - 1;
  const last = points[lastAt];
  const shown = h ?? last;
  const first = points[0].y;
  const pct = lastAt > 0 && first > 0 ? Math.round(((last.y - first) / first) * 100) : null;
  const better = pct != null && (invert ? pct < 0 : pct > 0);
  // With many sessions, a marker on every point turns the line into a string of beads.
  const dots = !raw && points.length <= 14;

  return (
    <div className="chart">
      <div className="chart-head" aria-live="polite">
        <strong>{format(shown.y)}</strong>
        <span className="muted small">{h || lastAt === 0 ? date(shown.x) : 'latest'}{h?.label ? ` · ${h.label}` : ''}</span>
        {!h && !plain && pct != null && pct !== 0 && <span className={`delta ${better ? 'up' : 'down'}`}>{pct > 0 ? '+' : '−'}{Math.abs(pct)} %</span>}
      </div>
      <svg ref={box} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}
        onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setHover(null)}>
        <defs>
          <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#00e5ff" stopOpacity="0.28" />
            <stop offset="1" stopColor="#00e5ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={pad.l} x2={W - pad.r} y1={sy(t)} y2={sy(t)} className="chart-grid" />
            <text x={pad.l - 8} y={sy(t) + 4} textAnchor="end" className="chart-axis">{format(t)}</text>
          </g>
        ))}
        <text x={pad.l} y={H - 6} className="chart-axis">{date(x0)}</text>
        <text x={W - pad.r} y={H - 6} textAnchor="end" className="chart-axis">{date(x1)}</text>
        {h && <line x1={sx(h.x)} x2={sx(h.x)} y1={pad.t} y2={H - pad.b} className="chart-cross" />}
        {lastAt > 0 && <path d={`${d} L${sx(last.x).toFixed(1)},${H - pad.b} L${sx(points[0].x).toFixed(1)},${H - pad.b} Z`} fill={`url(#${fill})`} className="chart-area" />}
        {raw?.map((p) => <circle key={p.x} cx={sx(p.x)} cy={sy(p.y)} r={2.6} className="chart-raw" />)}
        <path d={d} pathLength={1} className="chart-line" />
        {points.map((p, i) => (dots && i !== lastAt) || hover === i
          ? <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={hover === i ? 6 : 3.2} className={`chart-dot ${hover === i ? 'last' : 'past'}`} /> : null)}
        {hover == null && <circle cx={sx(last.x)} cy={sy(last.y)} r={9} className="chart-ring" />}
        {hover !== lastAt && <circle cx={sx(last.x)} cy={sy(last.y)} r={5} className="chart-dot last" />}
      </svg>
    </div>
  );
}

/** The same line at thumbnail size, for a row in a list: shape only, no axes. */
export function Spark({ values, width = 76, height = 28 }: { values: number[]; width?: number; height?: number }) {
  if (values.length < 2) return null;
  const lo = Math.min(...values);
  const span = Math.max(...values) - lo;
  const at = (v: number, i: number) => [3 + (i / (values.length - 1)) * (width - 6), span ? height - 4 - ((v - lo) / span) * (height - 8) : height / 2];
  const pts = values.map(at);
  const [ex, ey] = pts[pts.length - 1];
  return (
    <svg className="spark" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <path d={pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')} />
      <circle cx={ex} cy={ey} r={3} />
    </svg>
  );
}
