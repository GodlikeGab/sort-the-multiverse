import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { burst } from '../../../shared/burst';
import { play } from '../../../shared/sound';
import type { Opened } from '../decks';
import { Basin } from './Mold';

export const SPARK_COLORS = ['#eafdff', '#8debff', '#2fd3f2', '#19b6e0'];
/** Sparks off the iron: something was made. */
export function sparkle() {
  burst(SPARK_COLORS);
  play('success');
}
/** What was just struck glows and cools; what is finished is quenched, and steams. It lies over whatever its box holds. */
export const Heat = ({ quench }: { quench?: boolean }) => <span className="heat" aria-hidden>{quench && <><i /><i /><i /><i /><i /></>}</span>;

/** A deck of the Forge that has just come to its hundredth card, by whichever tool: once for each time the page is open. */
export function Forged({ x }: { x: Opened | null }) {
  const [on, setOn] = useState(false);
  const before = useRef<number | null>(null), told = useRef(false);
  const count = x?.count, whole = !!x?.deck.forge && count === x.size;
  useEffect(() => {
    if (count === undefined) return;
    const now = whole && before.current !== null && before.current !== count && !told.current;
    before.current = count;
    if (!whole) setOn(false);
    if (!now) return;
    // Added from the sheet of a card: not until that is put away.
    const wait = window.setInterval(() => {
      if (document.querySelector('.backdrop')) return;
      window.clearInterval(wait);
      told.current = true; setOn(true); sparkle();
    }, 120);
    return () => window.clearInterval(wait);
  }, [count, whole]);
  if (!on || !x) return null;
  return createPortal(
    <div className="celebrate forged" role="status" onClick={() => setOn(false)}>
      <div className="tempered quenched"><Basin><b>{x.size}</b></Basin><Heat quench /></div>
      <strong>The deck is forged</strong>
      <p>{x.deck.name} stands in your collection now</p>
      <Link className="btn primary" to={`/magic/collection/deck/${x.deck.id}`}>Open the deck</Link>
    </div>, document.body);
}
