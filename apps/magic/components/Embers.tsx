import type { CSSProperties } from 'react';

/** Embers over the fire of the Forge and of Sparks: each on its own way up, over and over. Only moves and fades, and none where motion is reduced. */
const EMBERS = Array.from({ length: 16 }, (_, i) => {
  const r = (k: number) => { const x = Math.sin((i + 1) * 12.9898 * k) * 43758.5453; return x - Math.floor(x); };
  return { '--x': `${(i % 4 === 0 ? 24 + r(1) * 52 : i % 2 ? 2 + r(1) * 20 : 78 + r(1) * 20).toFixed(1)}%`, '--w': `${(r(2) * 70 - 35).toFixed(0)}px`, '--s': (0.6 + r(3) * 0.85).toFixed(2), '--d': `${(4.5 + r(4) * 4).toFixed(2)}s`, '--at': `${(-r(5) * 10).toFixed(2)}s` } as CSSProperties;
});
export const Embers = () => <div className="embers" aria-hidden>{EMBERS.map((s, i) => <i key={i} style={s} />)}</div>;
