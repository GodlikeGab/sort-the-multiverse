import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { copyText } from '../../../shared/hooks';
import { say } from '../../../shared/say';
import { shareFile } from '../../../shared/share';
import { api, type Card, type Decision, type Project, type RoundInfo } from '../api';
import { BASICS } from '../lands';
import { fromProject, isDone } from '../collection';
import type { Opened } from '../decks';
import { CardTile } from './CardModal';
import { DeckCards, FEW } from './DeckCards';
import { Disc } from './Disc';
import { doorTo } from './Door';
import { LandPlate } from './LandPlan';
import { Gem, LAND_LIGHT, RoundStone, temperOf, type StoneRing } from './TableTop';

type List = Decision | 'undecided';
type Piles = Awaited<ReturnType<typeof api.piles>>;
export type Deck = Awaited<ReturnType<typeof api.deck>>;
/** A card with where it stands, as the sheet needs it. */
export interface Placed { card: Card; d: Decision | null; here: boolean }

const WORD: Record<List, string> = { keep: 'kept', maybe: 'maybe', cut: 'cut', undecided: 'left' };
const LIGHT = { keep: 'var(--keep)', maybe: 'var(--maybe)', cut: 'var(--cut)' };

/** A round as a hundred marks: how many stand for its kept cards, its maybes and its cut ones. What there is at all has at least one. */
export function hundred(r: Pick<RoundInfo, 'pool' | 'keep' | 'maybe' | 'cut'>): [number, number, number] {
  const n = [r.keep, r.maybe, r.cut].map((x) => (x ? Math.max(1, Math.round((x / Math.max(1, r.pool)) * 100)) : 0));
  const decided = r.keep + r.maybe + r.cut >= r.pool && r.pool > 0;
  const over = n[0] + n[1] + n[2] - (decided ? 100 : 99);
  if (over > 0 || decided) n[n.indexOf(Math.max(...n))] -= over;
  return n as [number, number, number];
}
export const ringOf = (r: RoundInfo): StoneRing => { const [k, m, c] = hundred(r); return { key: `r${r.number}`, front: [[k, LIGHT.keep], [m, LIGHT.maybe]], back: [[c, LIGHT.cut]] }; };
const ringOfDeck = (d: Deck): StoneRing => {
  let room = d.size;
  const take = (n: number) => { const k = Math.min(room, n); room -= k; return k; };
  return { key: 'deck', front: [[take(d.commander), '#fff'], [take(d.kept), 'var(--accent)'], ...d.colors.map((c): [number, string] => [take(d.lands[BASICS[c]] ?? 0), LAND_LIGHT[c]])] };
};

/** Cards standing on a ledge of the same stone, to flick through; what they are is cut in its front, and leads to all of them. `more` brings the next ones as the end comes near. */
export function Ledge({ kind, cards, total, name, to, more, onOpen, n = total, badge }: { kind?: Decision | 'deck-ledge'; cards: Card[]; total: number; name: string; to?: string; more?: () => void; onOpen: (c: Card) => void; /** The figure in its front, where some stand for several. */ n?: number; badge?: (c: Card) => string | undefined }) {
  const near = useRef(more);
  near.current = more;
  const mark = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const io = new IntersectionObserver((seen) => { if (seen.some((x) => x.isIntersecting)) near.current?.(); }, { root: el.parentElement, rootMargin: '0px 500px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const plate = <><b>{n.toLocaleString()}</b>{name}</>;
  return (
    <section className={`ledge ${kind ?? ''}`} aria-label={`${n} ${name}`}>
      <div className="ledge-cards">
        {cards.map((c) => <CardTile key={c.id} card={c} badge={badge?.(c)} onClick={() => onOpen(c)} />)}
        {cards.length < total && more && <span key={cards.length} ref={mark} className="ledge-end" />}
      </div>
      <div className="ledge-stone">{to ? <Link className="plate" to={to} aria-label={`All ${total} ${name}`}>{plate}<i className="go" aria-hidden /></Link> : <span className="plate">{plate}</span>}</div>
    </section>
  );
}


/** The cards of a round, each list on its own ledge. A round nobody has begun shows what waits in it. */
function RoundLedges({ pid, round, active, version, onOpen }: { pid: number; round: number; active: boolean; version: unknown; onOpen: (p: Placed) => void }) {
  const [got, setGot] = useState<{ round: number; piles: Piles } | null>(null);
  const busy = useRef(new Set<string>()); // each ledge for itself: two flicked at once both go on
  const long = useRef({ round, n: FEW }); // how many cards of a list are on its ledge: after a move as many stand there again
  useEffect(() => {
    let alive = true;
    if (long.current.round !== round) long.current = { round, n: FEW };
    api.piles(pid, round, 0, long.current.n).then((piles) => alive && setGot({ round, piles })).catch(() => {});
    return () => { alive = false; };
  }, [pid, round, version]);
  if (!got) return <div className="ledges wait-ledges" />;
  const { piles } = got;
  const more = (l: List) => {
    const from = piles[l].cards.length, mine = `${got.round} ${l}`;
    if (busy.current.has(mine)) return;
    busy.current.add(mine);
    long.current.n = Math.max(long.current.n, from + 36);
    void api.piles(pid, got.round, from, 36, l).then((r) => setGot((g) => (g && g.round === got.round && g.piles[l].cards.length === from ? { ...g, piles: { ...g.piles, [l]: { total: r[l].total, cards: [...g.piles[l].cards, ...r[l].cards] } } } : g))).catch(() => {}).finally(() => { busy.current.delete(mine); });
  };
  const shown = (['keep', 'maybe', 'cut'] as List[]).filter((l) => piles[l].total);
  return (
    <div className="ledges" key={got.round}>
      {(shown.length ? shown : (['undecided'] as List[]).filter((l) => piles[l].total)).map((l) => (
        <Ledge key={l} kind={l === 'undecided' ? undefined : l} cards={piles[l].cards} total={piles[l].total} name={WORD[l]} to={`/magic/projects/${pid}/rounds/${got.round}?list=${l}`} more={() => more(l)}
          onOpen={(card) => onOpen({ card, d: l === 'undecided' ? null : l, here: active })} />
      ))}
    </div>
  );
}

/** The basic lands of a finished deck, one row a color: fewer on the left, more on the right, never past a hundred cards. */
function Lands({ deck, onSet }: { deck: Deck; onSet: (lands: Record<string, number> | null) => void }) {
  const set = (name: string, n: number) => onSet({ ...deck.lands, [name]: n });
  if (!deck.colors.length) return <p className="small muted mid-line">Its lands come once the cards are back on this phone</p>;
  return (
    <div className="lands">
      {deck.colors.map((c) => {
        const name = BASICS[c], n = deck.lands[name] ?? 0;
        return (
          <div key={c} className="land" role="group" aria-label={name}>
            <button type="button" className="pebble less" aria-label={`One ${name} less`} disabled={!n} onClick={() => set(name, n - 1)} />
            <p aria-live="polite"><Gem c={c} /><b>{n}</b>{name}</p>
            <button type="button" className="pebble more" aria-label={`One ${name} more`} disabled={deck.total >= deck.size} onClick={() => set(name, n + 1)} />
          </div>
        );
      })}
      {deck.total !== deck.size && <button type="button" className="link-btn" onClick={() => onSet(null)}>Make it {deck.size}</button>}
    </div>
  );
}

/** The deck as text, ready before it is asked for: a phone shares only what a tap asks for at once. */
export function useList(pid: number, version: unknown) {
  const [data, setData] = useState<Awaited<ReturnType<typeof api.exportDeck>> | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    let alive = true;
    api.exportDeck(pid).then((d) => alive && setData(d)).catch(() => {});
    return () => { alive = false; };
  }, [pid, version]);
  const share = () => { if (data) void shareFile(new File([data.text], data.fileName, { type: 'text/plain' })); };
  const copy = async () => {
    if (!data) return;
    if (await copyText(data.text)) { setCopied(true); setTimeout(() => setCopied(false), 1800); } else say('The list could not be copied');
  };
  return { data, share, copy, copied };
}

/** The finished deck: its lands, what is left to do with it, and its cards. */
function Finished({ p, deck, version, onSet, onOpen, again }: { p: Project; deck: Deck; version: unknown; onSet: (lands: Record<string, number> | null) => void; onOpen: (p: Placed) => void; /** Another round, where one can begin. */ again?: ReactNode }) {
  const [x, setX] = useState<Opened | null>(null);
  const list = useList(p.id, `${version} ${JSON.stringify(deck.lands)}`);
  const whole = deck.total === deck.size, play = p.commander && whole ? doorTo(`p${p.id}`) : null;
  useEffect(() => { let alive = true; fromProject(p).then((o) => alive && setX({ ...o, deck: { ...o.deck, cards: o.deck.cards.filter((c) => o.of.has(c.id) && !o.deck.leaders.includes(c.id)) } })).catch(() => {}); return () => { alive = false; }; }, [p.id, version]);
  return (
    <>
      <Lands deck={deck} onSet={onSet} />
      <div className="discs">
        <Disc to={`/magic/projects/${p.id}/printings`} ico="cards" name="Printings" say={`Printings, ${deck.picked} of ${deck.of} chosen`} lit={deck.of ? deck.picked / deck.of : 0} />
        {/* As on a deck of the collection: a whole one is there to be played. The list is copied under Settings then. */}
        {play ? <Disc big href={play} ico="play" name="Play" say={`Play ${p.name}`} lit={1} tone="done" />
          : <Disc big ico="upload" name="Export" say="Export to ManaBox" onClick={list.share} disabled={!list.data?.text} lit={deck.total / deck.size} tone={whole ? 'done' : ''} />}
        {play ? <Disc ico="upload" name="Export" say="Export to ManaBox" onClick={list.share} disabled={!list.data?.text} />
          : <Disc ico="list" name={list.copied ? 'Copied' : 'Copy'} say="Copy the list" onClick={() => void list.copy()} disabled={!list.data?.text} />}
      </div>
      {/* What they cost stands there only once nothing is left to decide. */}
      {x && <DeckCards x={x} costs={isDone(p)} onOpen={(id) => onOpen({ card: x.of.get(id)!, d: p.state!.deckFromPool ? null : 'keep', here: true })} />}
      {again}
    </>
  );
}

/**
 * Every round of a project in one stone, from the first at the rim to the finished hundred inside, and
 * under it the cards of the one looked at: kept, maybe and cut. `pick` is that one; without it, the deck
 * once it is finished, else the round under way.
 */
export function Rounds({ p, rounds, pick, setPick, version, onOpen, onLands, onLanded, again }: { p: Project; rounds: RoundInfo[]; pick: string | null; setPick: (v: string) => void; version: unknown; onOpen: (p: Placed) => void; onLands: () => void; /** The lands of the finished deck are saved. */ onLanded: () => void; again?: ReactNode }) {
  const s = p.state!;
  const [deck, setDeck] = useState<Deck | null>(null);
  useEffect(() => {
    if (!s.complete) { setDeck(null); return; }
    let alive = true;
    api.deck(p.id).then((d) => alive && setDeck(d)).catch(() => {});
    return () => { alive = false; };
  }, [p.id, s.complete, version]);

  if (!rounds.length || (s.complete && !deck)) return <section className="rounds"><span className="round-stone" /></section>;
  const finished = s.complete && !s.remaining;
  const asked = pick === 'deck' && deck ? 'deck' : rounds.find((r) => String(r.number) === pick)?.number;
  const at = asked ?? (finished ? 'deck' : s.round);
  const r = rounds.find((x) => x.number === at);
  const rings = [...rounds.map(ringOf), ...(deck ? [ringOfDeck(deck)] : [])];

  const onSet = (lands: Record<string, number> | null) => {
    // Shown at once; saved after it, and if that fails the page shows what is.
    if (lands) setDeck((d) => d && { ...d, lands, own: true, total: d.commander + d.kept + Object.values(lands).reduce((a, b) => a + b, 0) });
    void api.setBasics(p.id, lands).then(() => !!lands, (e: Error) => { say(e.message); return false; }).then(async (shown) => { onLanded(); if (!shown) setDeck(await api.deck(p.id)); }).catch(() => {});
  };

  const [n, word] = !r && deck ? [deck.total, deck.total === deck.size ? 'cards' : deck.total < deck.size ? `${deck.size - deck.total} to go` : `${deck.total - deck.size} too many`]
    : r!.undecided ? [r!.undecided, 'left'] : r!.maybe ? [r!.maybe, r!.maybe === 1 ? 'maybe' : 'maybes'] : [r!.keep, 'kept'];
  const lands = deck ? deck.total - deck.commander - deck.kept : 0;
  return (
    <section className="rounds">
      <RoundStone rings={rings} heat={rounds.length} done={finished} at={r ? rounds.indexOf(r) : rings.length - 1} onPick={rings.length > 1 ? (i) => setPick(i < rounds.length ? String(rounds[i].number) : 'deck') : undefined}>
        <b key={at}>{n.toLocaleString()}</b><small>{word}</small>
      </RoundStone>
      {rings.length > 1 && (
        <div className="pebbles" role="group" aria-label="Tempers">
          {rounds.map((x) => <button key={x.number} type="button" className={`pebble tinted ${at === x.number ? 'on' : ''}`} style={{ '--t': temperOf(x.number) } as CSSProperties} aria-pressed={at === x.number} aria-label={`Temper ${x.number}`} onClick={() => setPick(String(x.number))}>{x.number}</button>)}
          {deck && <button type="button" className={`pebble ${at === 'deck' ? 'on' : ''}`} aria-pressed={at === 'deck'} aria-label="The deck" onClick={() => setPick('deck')}><i className="ink" data-ico="cards" aria-hidden /></button>}
        </div>
      )}
      <h2>{r ? `Temper ${r.number}` : 'The deck'}</h2>
      <p className="muted mid-line">{r ? (r.undecided || r.maybe ? `${(r.keep + r.maybe + r.cut).toLocaleString()} of ${r.pool.toLocaleString()} decided` : `out of ${r.pool.toLocaleString()} cards`)
        : `${deck!.commander ? 'Your commander, ' : ''}${deck!.kept} card${deck!.kept === 1 ? '' : 's'} and ${lands} basic land${lands === 1 ? '' : 's'}`}</p>
      {!finished && r?.status === 'active' && <LandPlate p={p} onOpen={onLands} />}
      {r ? <RoundLedges pid={p.id} round={r.number} active={r.status === 'active'} version={version} onOpen={onOpen} /> : <Finished p={p} deck={deck!} version={version} onSet={onSet} onOpen={onOpen} again={again} />}
    </section>
  );
}
