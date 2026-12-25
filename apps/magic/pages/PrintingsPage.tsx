import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Gone, Trouble, Wait } from '../../../shared/bits';
import { say } from '../../../shared/say';
import { shareText } from '../../../shared/share';
import { api, type Card, type PrintingPick } from '../api';
import { categoryOf } from '../cards';
import { CardModal } from '../components/CardModal';
import { Light } from '../components/Deck';
import { ExportBox, one } from '../components/Shared';
import { labelLine, type Printing } from '../scryfall';

type Deck = Awaited<ReturnType<typeof api.deckCards>>;
type Prices = Awaited<ReturnType<typeof api.deckPrices>>;

const usd = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const canFoil = (f: string[]) => f.includes('nonfoil') && (f.includes('foil') || f.includes('etched'));

/** A printing becomes a pick; foil-only printings are always bought foil. */
const toPick = (pr: Printing, foil: boolean): PrintingPick => ({
  scryfallId: pr.scryfallId, set: pr.set, setName: pr.setName, number: pr.number, image: pr.image,
  labels: pr.labels, finishes: pr.finishes, foil: pr.finishes.includes('nonfoil') ? foil : true,
});

/**
 * The final round: for every card of the finished deck, choose the printing
 * (art, variant, treatment) to buy. Prices appear only once every card has one.
 */
export default function PrintingsPage() {
  const { id } = useParams();
  const pid = id!;
  const [deck, setDeck] = useState<Deck | null>(null);
  const [picks, setPicks] = useState<Record<string, PrintingPick>>({});
  const [index, setIndex] = useState(0);
  const [tab, setTab] = useState<'pick' | 'deck'>('pick');
  const [printings, setPrintings] = useState<Record<string, Printing[] | 'error'>>({});
  const [prices, setPrices] = useState<Prices | null>(null);
  const [priceError, setPriceError] = useState(false);
  const [priceGo, setPriceGo] = useState(0); // asked again by hand
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Card | null>(null);
  const advance = useRef(0);

  useEffect(() => {
    api.deckCards(pid).then((d) => {
      setDeck(d);
      setPicks(d.picks);
      // Start at the first card without a printing.
      const first = d.cards.findIndex((c) => !d.picks[c.id]);
      setIndex(first < 0 ? 0 : first);
      if (first < 0 && d.cards.length) setTab('deck');
    }).catch((e) => setError(e.message));
  }, [pid]);

  const load = useCallback((card: Card | undefined) => {
    if (!card) return;
    api.printingsOf(card.id)
      .then((list) => setPrintings((m) => ({ ...m, [card.id]: list })))
      .catch(() => setPrintings((m) => ({ ...m, [card.id]: 'error' })));
  }, []);

  // The current card's printings, and the next card's in the background.
  useEffect(() => {
    if (!deck) return;
    load(deck.cards[index]);
    load(deck.cards[index + 1]);
  }, [deck, index, load]);

  const allPicked = !!deck && deck.cards.length > 0 && deck.cards.every((c) => picks[c.id]);

  // Prices are fetched fresh, and only once every card has a printing.
  useEffect(() => {
    if (!allPicked || tab !== 'deck') return;
    let cancelled = false;
    setPriceError(false);
    api.deckPrices(pid).then((p) => !cancelled && setPrices(p)).catch(() => !cancelled && setPriceError(true));
    return () => { cancelled = true; };
  }, [allPicked, tab, pid, picks, priceGo]);

  if (error) return <Gone to="/magic/projects" back="Projects">{error}</Gone>;
  if (!deck) return <main className="page"><div className="spinner" /></main>;

  const save = (card: Card, pick: PrintingPick | null) => {
    setPicks((m) => {
      const next = { ...m };
      if (pick) next[card.id] = pick;
      else delete next[card.id];
      return next;
    });
    void api.setPrinting(pid, card.id, pick);
  };

  const choose = (card: Card, pr: Printing) => {
    const prev = picks[card.id];
    save(card, { ...toPick(pr, prev?.foil ?? false), ...(prev?.own && prev.scryfallId === pr.scryfallId ? { own: true } : {}) });
    // Move on to the next card still without a printing.
    const ticket = ++advance.current;
    window.setTimeout(() => {
      if (ticket !== advance.current) return;
      const after = deck.cards.findIndex((c, i) => i > index && !picks[c.id] && c.id !== card.id);
      const wrap = deck.cards.findIndex((c) => !picks[c.id] && c.id !== card.id);
      const next = after >= 0 ? after : wrap;
      if (next >= 0) setIndex(next);
      else setTab('deck');
    }, 350);
  };

  const change = (card: Card, patch: Partial<PrintingPick>) => {
    const pick = picks[card.id];
    if (pick) save(card, { ...pick, ...patch });
  };
  /** Foil or not, and whether it is already yours. */
  const checks = (card: Card) => {
    const pick = picks[card.id];
    if (!pick) return null;
    return (
      <div className="pick-checks">
        {canFoil(pick.finishes) && <button type="button" className={`chip ${pick.foil ? 'on' : ''}`} aria-pressed={pick.foil} onClick={() => change(card, { foil: !pick.foil })}>Foil</button>}
        <button type="button" className={`chip ${pick.own ? 'on' : ''}`} aria-pressed={!!pick.own} onClick={() => change(card, { own: pick.own ? undefined : true })}>I own it</button>
      </div>
    );
  };

  const done = deck.cards.filter((c) => picks[c.id]).length;
  const card = deck.cards[index];
  const list = card ? printings[card.id] : undefined;
  const pick = card ? picks[card.id] : undefined;
  const missing = deck.cards.filter((c) => picks[c.id] && !picks[c.id].own);
  const shareMissing = async () => {
    const text = missing.map((c) => { const k = picks[c.id]; return `1 ${c.name} (${k.set.toUpperCase()}) ${k.number}${k.foil ? ' foil' : ''}`; }).join('\n');
    if (await shareText(text) === 'copied') say('List copied');
  };
  const seen = viewing && picks[viewing.id];

  const step = (by: number) => setIndex(Math.min(deck.cards.length - 1, Math.max(0, index + by)));

  return (
    <main className="page printings-page">
      <Light src={(tab === 'pick' ? pick?.image ?? card?.images.normal : null) ?? deck.cards[0]?.images.normal} />
      <Link to={`/magic/projects/${pid}`} className="back-link">‹ Project</Link>
      <h1>Printings</h1>
      <div className="chosen">
        <p className={`goal ${allPicked ? 'met' : ''}`}><span><b>{done}</b>of {deck.cards.length} chosen</span><span>{allPicked ? 'All set' : <><b>{deck.cards.length - done}</b>to go</>}</span></p>
        <div className="progress" aria-hidden><span style={{ width: `${deck.cards.length ? (done / deck.cards.length) * 100 : 0}%` }} /></div>
      </div>
      <div className="seg views" role="group" aria-label="Show">
        <button type="button" className={tab === 'pick' ? 'on' : ''} aria-pressed={tab === 'pick'} onClick={() => setTab('pick')}>Card by card</button>
        <button type="button" className={tab === 'deck' ? 'on' : ''} aria-pressed={tab === 'deck'} onClick={() => setTab('deck')}>{allPicked ? 'Deck and price' : 'The deck'}</button>
      </div>

      {tab === 'pick' && card && <>
        <div className="pick-nav">
          <button type="button" className="step" onClick={() => step(-1)} disabled={index === 0} aria-label="Previous card"><i className="go back" aria-hidden /></button>
          <div>
            <h2>{card.name}</h2>
            <span className="muted small">{card.id === deck.commanderId ? 'Commander' : one(categoryOf(card.typeLine))}, {index + 1} of {deck.cards.length}</span>
          </div>
          <button type="button" className="step" onClick={() => step(1)} disabled={index >= deck.cards.length - 1} aria-label="Next card"><i className="go" aria-hidden /></button>
        </div>
        {checks(card)}
        {list === 'error' && <Trouble onRetry={() => load(card)}>The printings aren’t loading right now.</Trouble>}
        {!list && <Wait as="cards" n={6} />}
        {list && list !== 'error' && (
          <div className="print-wall">
            {list.map((pr) => {
              const on = pick?.scryfallId === pr.scryfallId;
              return (
                <button type="button" key={pr.scryfallId} className={`print ${on ? 'on' : ''}`} onClick={() => choose(card, pr)} aria-pressed={on}>
                  {pr.image ? <img src={pr.image} alt="" loading="lazy" /> : <span className="plain-card">{pr.setName}</span>}
                  <strong>{pr.setName}</strong>
                  <span>{pr.set.toUpperCase()} {pr.number}, {pr.released.slice(0, 4)}</span>
                  {pr.labels.length > 0 && <span>{labelLine(pr.labels)}</span>}
                </button>
              );
            })}
          </div>
        )}
      </>}

      {tab === 'deck' && <>
        <section className="round-now">
          {allPicked ? (
            prices ? <>
              <strong className="figure">{usd(prices.toBuy)}</strong>
              <p className="muted">{prices.toBuy < prices.total ? `left to buy, ${usd(prices.total)} for the whole deck` : 'for the whole deck'}</p>
              <p className="small faint">Scryfall’s prices today, in US dollars{prices.unpriced > 0 ? `. ${prices.unpriced} card${prices.unpriced === 1 ? ' has' : 's have'} no price` : ''}</p>
            </> : priceError ? <Trouble onRetry={() => setPriceGo((n) => n + 1)}>The prices aren’t loading right now.</Trouble> : <div className="spinner" />
          ) : <p className="muted mid-line">The deck’s price appears once every card has a printing</p>}
        </section>
        <div className="deck-wall">
          {deck.cards.map((c, i) => {
            const pk = picks[c.id];
            const price = allPicked && prices ? prices.lines[c.id] : undefined;
            return (
              <button key={c.id} type="button" className={`print ${pk ? '' : 'none-yet'}`} onClick={() => { if (pk) setViewing(c); else { setIndex(i); setTab('pick'); } }}
                aria-label={`${c.name}, ${pk ? `${pk.setName} number ${pk.number}${pk.foil ? ', foil' : ''}${pk.own ? ', owned' : ''}` : 'no printing yet'}`}>
                {pk?.image ?? c.images.normal ? <img src={(pk?.image ?? c.images.normal)!} alt="" loading="lazy" /> : <span className="plain-card">{c.name}</span>}
                {pk?.own && <span className="own-mark" aria-hidden><i className="ink" data-ico="check" /></span>}
                {price !== undefined && <strong>{price == null ? 'No price' : usd(price)}</strong>}
                <span>{pk ? `${pk.set.toUpperCase()} ${pk.number}${pk.foil ? ', foil' : ''}` : 'Choose one'}</span>
              </button>
            );
          })}
        </div>
        {missing.length > 0 && <button type="button" className="btn wide-btn" onClick={() => void shareMissing()}>Share {missing.length === deck.cards.length ? 'the list' : `the ${missing.length} left to buy`}</button>}
        <h2 className="sec-head">The decklist</h2>
        <p className="muted small mid-line">With the set and number of each printing</p>
        <ExportBox projectId={pid} version={JSON.stringify(picks)} />
      </>}
      {viewing && seen && (
        <CardModal card={viewing} pid={pid} image={seen.image?.replace('/normal/', '/large/')} foil={seen.foil} onClose={() => setViewing(null)} actions={<>
          <p className="mid-line small muted">{[seen.setName, seen.number, ...(seen.foil ? ['foil'] : []), ...(allPicked && prices?.lines[viewing.id] != null ? [usd(prices.lines[viewing.id]!)] : [])].join(', ')}</p>
          {checks(viewing)}
          <button type="button" className="btn primary wide-btn" onClick={() => { setIndex(deck.cards.indexOf(viewing)); setTab('pick'); setViewing(null); }}>Another printing</button>
        </>} />
      )}
    </main>
  );
}
