import { useMemo, useRef, useState } from 'react';

export interface Point { x: number; y: number; label?: string }

/**
 * A single-series line chart: 2px line, round markers, light grid, and a
 * tooltip for the nearest point under the finger or pointer. The title names
 * the series, so no legend is needed.
 */
export function LineChart({ points, format, invert = false, height = 180, ariaLabel }: {
  points: Point[]; // x = time in ms
  format: (y: number) => string;
  invert?: boolean; // lower is better (e.g. run times): the axis grows downward
  height?: number;
  ariaLabel: string;
}) {
  const box = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const W = 360; // close to a phone's width, so text and marks render near their real size
  const H = height;
  const pad = { l: 48, r: 10, t: 10, b: 24 };

  const geo = useMemo(() => {
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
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
  }, [points, H, invert, pad.l, pad.r, pad.t, pad.b]);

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

  return (
    <div className="chart">
      <svg ref={box} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}
        onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setHover(null)}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={pad.l} x2={W - pad.r} y1={sy(t)} y2={sy(t)} className="chart-grid" />
            <text x={pad.l - 8} y={sy(t) + 4} textAnchor="end" className="chart-axis">{format(t)}</text>
          </g>
        ))}
        <text x={pad.l} y={H - 6} className="chart-axis">{date(x0)}</text>
        <text x={W - pad.r} y={H - 6} textAnchor="end" className="chart-axis">{date(x1)}</text>
        {h && <line x1={sx(h.x)} x2={sx(h.x)} y1={pad.t} y2={H - pad.b} className="chart-cross" />}
        <path d={d} className="chart-line" />
        {points.map((p, i) => (
          <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={hover === i ? 6 : 4.5} className="chart-dot" />
        ))}
      </svg>
      <div className="chart-tip" aria-live="polite">
        {h ? <><strong>{format(h.y)}</strong> · {new Date(h.x).toLocaleDateString()}{h.label ? ` · ${h.label}` : ''}</>
          : <span className="faint">Tap the chart for a value</span>}
      </div>
    </div>
  );
}
