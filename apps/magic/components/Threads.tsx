import { useId } from 'react';

const W = 340, C = W / 2;
/**
 * A round as threads: those of the cards kept draw together toward the next figure, those of the cut
 * ones fall away, and what is not decided yet hangs straight. `from` and `to` are the widths of the
 * round and of the next one, as shares of the widest.
 */
export function Threads({ total, kept, left = 0, from = 1, to, h = 86 }: { total: number; kept: number; left?: number; from?: number; to: number; h?: number }) {
  const id = useId();
  const n = Math.max(14, Math.round(58 * from)), half = Math.ceil(n / 2);
  const share = (v: number) => (v > 0 ? Math.max(1, Math.round((half * v) / Math.max(1, total))) : 0);
  const k = share(kept), u = Math.min(half - k, share(left));
  // Spread evenly, and the same on both sides of the middle.
  const order = Array.from({ length: half }, (_, j) => j).sort((a, b) => ((a * 0.618034) % 1) - ((b * 0.618034) % 1));
  const stay = new Set(order.slice(0, k)), hang = new Set(order.slice(k, k + u));
  const wide = W * Math.max(0.24, from) - 8, end = Math.min(wide, Math.max(k * 5, W * to - 8));
  const lines = { keep: '', left: '', cut: '' };
  let rank = 0;
  for (let j = 0; j < half; j++) {
    const a = ((j + 0.5) * wide) / (2 * half), r = stay.has(j) ? rank++ : 0, b = ((r + 0.5) * end) / (2 * Math.max(1, k));
    for (const s of [-1, 1]) {
      const x = (C + s * a).toFixed(1), at = (d: number) => (C + s * d).toFixed(1);
      if (stay.has(j)) lines.keep += `M${x} 0C${x} ${h * 0.56} ${at(b)} ${h * 0.42} ${at(b)} ${h}`;
      else if (hang.has(j)) lines.left += `M${x} 0V${h}`;
      else lines.cut += `M${x} 0C${x} ${h * 0.3} ${at(a + 3)} ${h * 0.44} ${at(a + 11)} ${h * 0.72}`;
    }
  }
  const fade = (name: string, from: string, stops: [number, number][]) => (
    <linearGradient id={`${id}${name}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>{stops.map(([at, o]) => <stop key={at} offset={at} stopColor={from} stopOpacity={o} />)}</linearGradient>
  );
  return (
    <svg className="threads" viewBox={`0 0 ${W} ${h}`} aria-hidden>
      <defs>
        {fade('c', '#a9bac0', [[0, 0.5], [0.3, 0.3], [0.68, 0]])}{fade('l', '#a9bac0', [[0, 0.5], [0.4, 0.34], [1, 0]])}
        <linearGradient id={`${id}k`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}><stop offset="0" stopColor="#a9bac0" stopOpacity="0.6" /><stop offset="0.6" stopColor="#22e3ff" /><stop offset="1" stopColor="#c9f8ff" /></linearGradient>
      </defs>
      {lines.cut && <path d={lines.cut} stroke={`url(#${id}c)`} />}
      {lines.left && <path d={lines.left} stroke={`url(#${id}l)`} />}
      {lines.keep && <path d={lines.keep} stroke={`url(#${id}k)`} strokeWidth="1.5" />}
    </svg>
  );
}
