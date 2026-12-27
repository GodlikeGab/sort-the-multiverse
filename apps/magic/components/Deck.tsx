import { useEffect, useState, type CSSProperties } from 'react';
import { Solid } from '../../../shared/Solid';
import { api } from '../api';
import { Glow } from './Glow';

/** The light of the card that leads a page. When another card takes the lead, its light comes in over the last one. */
export const Light = ({ src, colors }: { src?: string | null; colors?: string[] }) => <div className={`page-light ${src ? 'lit' : ''}`} aria-hidden><Glow src={src} colors={'WUBRG'.split('').filter((c) => colors?.includes(c)).join('')} /></div>;

/** The last two cards kept in a project: they stand behind the one that leads it. */
export function useBehind(id: number | null | undefined, version?: unknown) {
  const [two, setTwo] = useState<(string | null)[]>([]);
  useEffect(() => {
    setTwo([]);
    if (id == null) return;
    let alive = true;
    api.recentDecisions(id, 40).then((r) => alive && setTwo(r.filter((x) => x.d === 'keep').slice(0, 2).map((x) => x.card.images.normal))).catch(() => {});
    return () => { alive = false; };
  }, [id, version]);
  return two;
}

/**
 * A deck: a block of cards (Solid.tsx), as thick as the `n` it holds, with its own card in front, whole,
 * and two more fanned out behind it. On the table, the stone shows its foot.
 */
export function Stack({ art, behind = [], n = 0, most = 100, dusk }: { art: string | null; behind?: (string | null)[]; n?: number; /** As thick as this many at the most. */ most?: number; /** Can stand in the dark: a cover over its front, clear until it is told otherwise. */ dusk?: boolean }) {
  return (
    <span className="deck">
      {[1, 0].map((i) => <i key={i}>{behind[i] && <img src={behind[i]!} alt="" />}</i>)}
      <Solid mirror className="deck-block" style={{ '--thick': (0.025 + Math.min(most, n) * 0.0031).toFixed(3) } as CSSProperties} sides={{ front: <>{art ? <img src={art} alt="" /> : <b className="card-back" />}{dusk && <b className="dusk" />}</>, back: <b className="card-back" />, left: <i />, right: <i /> }} />
    </span>
  );
}
