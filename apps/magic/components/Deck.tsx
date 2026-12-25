import { useEffect, useState } from 'react';
import { api } from '../api';

/**
 * The light of the card that leads a page: the picture blurred until only its colours are left.
 * When another card takes the lead, its light fades in over the last one.
 */
export function Light({ src }: { src?: string | null }) {
  const [two, setTwo] = useState<(string | null | undefined)[]>([src]);
  if (two[two.length - 1] !== src) setTwo([two[two.length - 1], src]);
  return (
    <div className="page-light" aria-hidden>
      {two.map((u, i) => u && <span key={u} className={i === two.length - 1 ? 'on' : ''} style={{ backgroundImage: `url("${u}")` }} />)}
    </div>
  );
}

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

/** A deck seen from the front: its card, whole, and two more fanned out behind it. On the table, the stone shows its foot. */
export function Stack({ art, behind = [] }: { art: string | null; behind?: (string | null)[] }) {
  return (
    <span className="deck">
      {[1, 0].map((i) => <i key={i}>{behind[i] && <img src={behind[i]!} alt="" />}</i>)}
      {art ? <img src={art} alt="" /> : <b className="card-back" />}
      {art && <span className="mirror" aria-hidden><img src={art} alt="" /></span>}
    </span>
  );
}
