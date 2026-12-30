import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { say } from '../../../shared/say';
import type { Card } from '../api';
import { decks, standing, type DeckCard, type Opened, type Way } from '../decks';
import { frontOf, said, share } from '../edhrec';
import { cardOf, type Offer } from '../ideas';
import { wakeKeyboard } from '../keyboard';
import { CardModal } from './CardModal';
import { DeckCardSheet } from './DeckCardSheet';
import { Disc } from './Disc';
import { ChipBar } from './ChipBar';
import { Pic } from './Pic';

/** The three tools of a deck in the Forge, the one it was begun with in the middle. */
export const WAYS: Record<Way, { name: string; ico: string; note: string }> = {
  blueprint: { name: 'Blueprint', ico: 'blueprint', note: 'From its EDHREC page' },
  anvil: { name: 'Anvil', ico: 'anvil', note: 'Type the cards in' },
  apprentice: { name: 'Apprentice', ico: 'bulb', note: 'Ideas from a few words' },
};
const ROUND: Record<Way, [Way, Way, Way]> = { blueprint: ['anvil', 'blueprint', 'apprentice'], anvil: ['blueprint', 'anvil', 'apprentice'], apprentice: ['blueprint', 'apprentice', 'anvil'] };
export const toolTo = (id: string, w: Way) => (w === 'blueprint' ? `/magic/projects/deck/${id}/blueprint` : w === 'anvil' ? `/magic/projects/deck/${id}/anvil` : `/magic/projects/deck/${id}/apprentice`);
export function Tools({ x }: { x: Opened }) {
  const { deck } = x;
  return (
    <div className="discs">
      {ROUND[deck.forge ?? 'anvil'].map((w, i) => <Disc key={w} big={i === 1} to={toolTo(deck.id, w)} ico={WAYS[w].ico} name={WAYS[w].name} say={`${WAYS[w].name}: ${WAYS[w].note.toLowerCase()}`} lit={i === 1 ? Math.min(1, x.count / x.size) : 0} disabled={w === 'blueprint' && !deck.leaders.length} onClick={w === 'anvil' ? wakeKeyboard : undefined} />)}
    </div>
  );
}

/** A deck while cards are chosen for it. `there` knows its cards by the name on their front. */
export function useBench(id: string) {
  const [x, setX] = useState<Opened | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => decks.open(id).then(setX).catch((e: Error) => setError(e.message)), [id]);
  useEffect(() => { void load(); }, [load]);
  const there = useMemo(() => new Map((x?.deck.cards ?? []).map((c) => [frontOf(c.name), c])), [x]);
  const busy = useRef(new Set<string>());
  /** Into the deck, or out of it again. */
  const turn = async (o: Offer) => {
    if (busy.current.has(o.name)) return; // two quick taps are one
    busy.current.add(o.name);
    try {
      const had = there.get(frontOf(o.name));
      if (had) {
        const led = x!.deck.leaders.includes(had.id);
        if (led) { say(`${had.name} leads the deck`); return; }
        await decks.step(id, had.id, -had.n);
        say(`${had.name} taken out`, () => decks.putBack(id, had, led).then(load));
      } else {
        const card = await cardOf(o);
        await decks.add(id, card);
      }
      await load();
    } catch (e) { say((e as Error).message); } finally { busy.current.delete(o.name); }
  };
  return { x, error, load, there, turn };
}
export type Bench = ReturnType<typeof useBench>;

/** How the decks of others play a card: how many of them, and how much more than decks elsewhere. */
function Figures({ o, place }: { o: Offer; place?: string }) {
  const r = o.rec;
  if (!r) return null;
  const f = said(r);
  return (
    <section className="figures" aria-label="From EDHREC">
      <dl>
        <div><dt>Played in</dt><dd>{f.share ?? 'New'}</dd></div>
        <div><dt>Synergy</dt><dd>{f.synergy ?? '–'}</dd></div>
        <div><dt>Lift</dt><dd>{f.lift ?? '–'}</dd></div>
        <div><dt>Trend</dt><dd>{f.trend ?? '–'}</dd></div>
      </dl>
      <p className="small muted">{[r.of > 0 && `${r.inDecks.toLocaleString()} of ${r.of.toLocaleString()} decks`, place].filter(Boolean).join(', ')}</p>
    </section>
  );
}

const FIRST = 24;
/** Cards to choose from: a tap reads one, the stone on its edge puts it into the deck or takes it out. */
export function Offers({ bench, offers, place }: { bench: Bench; offers: Offer[]; /** What place a card has in its list. */ place?: (o: Offer) => string }) {
  const { x, there, turn, load } = bench;
  const [n, setN] = useState(FIRST);
  const [open, setOpen] = useState<{ o: Offer; card: Card } | null>(null);
  useEffect(() => setN(FIRST), [offers]);
  const end = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const io = new IntersectionObserver((s) => { if (s.some((e) => e.isIntersecting)) setN((k) => k + FIRST); }, { rootMargin: '900px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const read = (o: Offer) => cardOf(o).then((card) => setOpen({ o, card })).catch((e: Error) => say(e.message));
  if (!x) return null;
  const inIt: DeckCard | undefined = open ? there.get(frontOf(open.o.name)) : undefined;
  return (
    <>
      <div className="offers">
        {offers.slice(0, n).map((o) => {
          const had = there.has(frontOf(o.name)), f = o.rec && said(o.rec);
          return (
            <div key={o.id} className={`offer ${had ? 'in' : ''}`}>
              <button type="button" className="tile" aria-label={`Read ${o.name}`} onClick={() => void read(o)}><Pic src={o.image} name={o.name} /></button>
              <button type="button" className={`pebble ${had ? 'on' : 'more'}`} aria-label={had ? `Take ${o.name} out` : `Add ${o.name}`} aria-pressed={had} onClick={() => void turn(o)}>{had && <i className="ink" data-ico="check" aria-hidden />}</button>
              {f && <p className="offer-says">{f.share && <b>{f.share}</b>}<span>{f.synergy && <>{f.synergy} synergy</>}</span>{f.lift && <span>{f.lift} lift</span>}</p>}
            </div>
          );
        })}
      </div>
      {n < offers.length && <span key={n} ref={end} className="more-below" />}
      {open && (inIt ? <DeckCardSheet x={x} id={inIt.id} onChanged={load} onClose={() => setOpen(null)}><Figures o={open.o} place={place?.(open.o)} /></DeckCardSheet>
        : <CardModal card={open.card} image={open.o.image} onClose={() => setOpen(null)} actions={<><Figures o={open.o} place={place?.(open.o)} /><button type="button" className="btn primary wide-btn" onClick={() => void turn(open.o)}>Add to the deck</button></>} />)}
    </>
  );
}

/** The head of a tool's page: what it is, and how far the deck is. */
export const benchNote = (x: Opened) => `${x.deck.name}, ${standing(x.count, x.size)}`;
export const byShare = (os: Offer[]) => [...os].sort((a, b) => (b.rec ? share(b.rec) : 0) - (a.rec ? share(a.rec) : 0));

/** Chips in a row that scrolls sideways, each with a figure where it has one. */
export function Chips<T extends string>({ label, all, at, onPick }: { label: string; all: { key: T; name: string; note?: ReactNode; full?: boolean }[]; at: T; onPick: (k: T) => void }) {
  return (
    <ChipBar label={label} at={at}>
      {all.map((c) => <button key={c.key} type="button" className={`type-chip ${at === c.key ? 'on' : ''}`} aria-pressed={at === c.key} onClick={() => onPick(c.key)}>{c.full && <i className="ink" data-ico="check" aria-hidden />}{c.name}{c.note != null && <span>{c.note}</span>}</button>)}
    </ChipBar>
  );
}
