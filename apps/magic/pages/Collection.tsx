import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Empty } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { priced, PARTS, shelves, type Part } from '../collection';
import { useCopy } from '../components/Copy';
import { Light, Stack } from '../components/Deck';
import { Disc } from '../components/Disc';
import { Parts } from '../components/Parts';
import { RateNote } from '../components/Prints';
import { Shelf } from '../components/Shelf';
import { Title } from '../components/Title';
import { OnTable } from '../components/TableTop';
import { faceOf, standing, type Opened, type Shelf as Place } from '../decks';
import { wakeKeyboard } from '../keyboard';
import { money, useRate } from '../money';
import { owned } from '../owned';
import { usePrices } from '../prices';
import { OwnedCards } from './OwnedCards';

/** The part the collection was left at, and the deck its table stood at in each. */
const LAST = 'stm.part';
const last = () => { try { const p = localStorage.getItem(LAST); return PARTS.some(([k]) => k === p) ? (p as Part) : null; } catch { return null; } };
const stood: Partial<Record<Place, string>> = {};

const NONE: Record<Place, { title: string; text: string; add: string; to: string }> = {
  decks: { title: 'Your decks', text: 'A project you finish in the Forge stands here by itself. A list from somewhere else can be brought in.', add: 'New deck', to: '/magic/collection/new' },
  precons: { title: 'Your precons', text: 'Every Commander deck Wizards has sold, with the printings that were in it.', add: 'Add a precon', to: '/magic/collection/new?way=precon' },
  other: { title: 'Other formats', text: 'Duel decks, challengers, Planechase, starter kits, the Secret Lair Dandân deck, or a list of your own.', add: 'Add a deck', to: '/magic/collection/new?way=other' },
};
/** Where a deck opens: a finished project in the Forge, where it was made. */
const toDeck = (x: Opened) => (x.project ? `/magic/projects/${x.project}` : `/magic/collection/deck/${x.deck.id}`);

/** One place of decks: they stand round the table, each with what it is worth, and below it all of them as rows. */
function Decks({ place, all }: { place: Place; all: Opened[] }) {
  const [id, setId] = useState(stood[place]);
  const words = useRef<HTMLElement>(null);
  const nav = useNavigate();
  useRate();
  const cards = useMemo(() => all.flatMap(priced), [all]);
  const prices = usePrices(cards);
  const worth = useMemo(() => new Map(all.map((x) => [x.deck.id, prices.worth(priced(x))])), [all, prices]);
  const said = (x: Opened) => { const w = worth.get(x.deck.id)!; return w.open === 0 || w.usd > 0 ? money(w.usd) : null; };
  const at = Math.max(0, all.findIndex((x) => x.deck.id === id)), x = all[at] as Opened | undefined;
  const copy = useCopy(x?.deck), none = NONE[place];

  if (!x) return (
    <main className="page projects-page collection-page">
      <Parts at={place} />
      <section className="lead first">
        <OnTable><span className="lead-card"><Stack art={null} /></span></OnTable>
        <h1>{none.title}</h1>
        <p className="muted">{none.text}</p>
        <div className="lead-acts"><Link className="btn primary" to={none.to}>{none.add}</Link></div>
      </section>
    </main>
  );
  const { deck } = x, to = toDeck(x), from = { state: { back: place } }, total = [...worth.values()].reduce((a, w) => a + w.usd, 0);
  return (
    <main className="page projects-page collection-page">
      <Light src={faceOf(x)} colors={x.colors} />
      <Parts at={place} worth={{ figure: total || !cards.length ? money(total) : null, of: all.length === 1 ? 'in one deck' : `in ${all.length} decks` }} />
      <Shelf label="Your decks" at={at} setAt={(i) => { stood[place] = all[i].deck.id; setId(stood[place]); }} behind={[]} words={words} onOpen={() => nav(to, from)}
        decks={all.map((d) => ({ id: d.deck.id, name: d.deck.name, art: faceOf(d), n: d.count, colors: d.colors, lit: Math.min(100, Math.round((d.count / Math.max(1, d.size)) * 100)) }))} />
      <section className="lead" ref={words}>
        <Fragment key={deck.id}>
          <Title of={deck.name}><Link to={to} {...from}>{deck.name}</Link><Crown pic={faceOf(x) && <img src={faceOf(x)!} alt="" />} name={deck.name} note={said(x) ?? undefined} /></Title>
          <p className="muted">{[standing(x.count, x.size), said(x)].filter(Boolean).join(', ')}</p>
          <div className="discs">
            {x.project ? <Disc to={`/magic/projects/${x.project}/printings`} ico="cards" name="Printings" say={`The printings of ${deck.name}`} />
              : <Disc to={`${to}/add`} onClick={wakeKeyboard} ico="plus" name="Add" say={`Add cards to ${deck.name}`} />}
            <Disc big to={to} state={from.state} ico={x.project ? 'check' : 'cards'} name="Open" say={`Open ${deck.name}`} lit={Math.min(1, x.count / Math.max(1, x.size))} tone={x.count === x.size ? 'done' : ''} />
            <Disc ico="list" name={copy.copied ? 'Copied' : 'Copy'} say="Copy the list" onClick={copy.copy} disabled={!x.count} />
          </div>
        </Fragment>
      </section>
      <div className="lead-acts shelf-acts"><Link className="btn" to={none.to}><i className="ink" data-ico="plus" aria-hidden />{none.add}</Link></div>
      {all.length > 1 && <>
        <h2 className="sec-head">All of them</h2>
        <div className="rows">
          {all.map((d) => (
            <Link key={d.deck.id} className="deck-row" to={toDeck(d)} {...from}>
              <span className="row-stone still" aria-hidden>{faceOf(d) ? <img src={faceOf(d)!} alt="" loading="lazy" /> : <span className="thumb-empty" />}</span>
              <span><strong>{d.deck.name}</strong><span className="small muted">{d.project ? 'Made in the Forge' : standing(d.count, d.size)}</span></span>
              <b className="price">{said(d) ?? ''}</b>
            </Link>
          ))}
        </div>
      </>}
      <div className="worth-note">{prices.failed && !total ? <p className="small faint">The prices come when you’re online</p> : <RateNote />}</div>
    </main>
  );
}

/** What you own, in four parts: single cards, decks, precons, and decks for other ways to play. */
export default function Collection() {
  const asked = useSearchParams()[0].get('of') as Part | null;
  const [all, setAll] = useState<Record<Place, Opened[]> | null>(null);
  const [first, setFirst] = useState<Part | null>(last);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => shelves().then(async (s) => {
      // The first time there is no part it was left at: the first one that holds something.
      const cards = last() ? 1 : (await owned.all()).length;
      if (!alive) return;
      setFirst((f) => f ?? (cards ? 'cards' : (['decks', 'precons', 'other'] as const).find((p) => s[p].length) ?? 'cards'));
      setAll(s);
    }).catch((e: Error) => alive && setError(e.message));
    void load();
    window.addEventListener('stm:projects', load); // card texts that came after a restore
    return () => { alive = false; window.removeEventListener('stm:projects', load); };
  }, []);
  const at = PARTS.some(([k]) => k === asked) ? asked! : first;
  useEffect(() => { if (asked && at) { setFirst(at); try { localStorage.setItem(LAST, at); } catch { /* ignore */ } } }, [asked, at]);

  if (error) return <main className="page"><Empty ico="cards" title="Your collection could not be read" text={error} /></main>;
  if (!at || (!all && at !== 'cards')) return <main className="page projects-page collection-page">{at && <Parts at={at} />}<div className="spinner" /></main>;
  return at === 'cards' ? <OwnedCards /> : <Decks key={at} place={at} all={all![at]} />;
}
