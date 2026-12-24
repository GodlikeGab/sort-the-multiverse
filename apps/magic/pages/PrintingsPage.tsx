import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, type Card, type PrintingPick } from '../api';
import { categoryOf } from '../cards';
import { ExportBox } from '../components/Shared';
import type { Printing } from '../scryfall';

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
  const [priceError, setPriceError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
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
    setPriceError(null);
    api.deckPrices(pid).then((p) => !cancelled && setPrices(p)).catch((e) => !cancelled && setPriceError(e.message));
    return () => { cancelled = true; };
  }, [allPicked, tab, pid, picks]);

  if (error) return <main className="page"><p className="error">{error}</p><Link to={`/magic/projects/${pid}`}>Back</Link></main>;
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
    save(card, toPick(pr, prev?.foil ?? false));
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

  const setFoil = (card: Card, foil: boolean) => {
    const pick = picks[card.id];
    if (pick) save(card, { ...pick, foil });
  };

  const done = deck.cards.filter((c) => picks[c.id]).length;
  const card = deck.cards[index];
  const list = card ? printings[card.id] : undefined;
  const pick = card ? picks[card.id] : undefined;

  const head = (
    <div className="page-head" style={{ marginBottom: 10 }}>
      <div style={{ minWidth: 0, flex: 1 }}>
        <Link to={`/magic/projects/${pid}`} className="back-link">‹ Project</Link>
        <h1>Pick printings</h1>
        <div className="muted small">{done} of {deck.cards.length} cards have a printing</div>
      </div>
    </div>
  );

  return (
    <main className="page" style={{ maxWidth: 860 }}>
      {head}
      <div className="progress" style={{ marginBottom: 12 }} aria-hidden>
        <span style={{ width: `${deck.cards.length ? (done / deck.cards.length) * 100 : 0}%`, background: 'var(--accent)' }} />
      </div>
      <div className="seg full" style={{ marginBottom: 14 }}>
        <button className={tab === 'pick' ? 'on' : ''} onClick={() => setTab('pick')}>Pick</button>
        <button className={tab === 'deck' ? 'on' : ''} onClick={() => setTab('deck')}>Deck{allPicked ? ' & price' : ''}</button>
      </div>

      {tab === 'pick' && card && (
        <div className="stack">
          <div className="pick-nav">
            <button className="btn sm" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0} aria-label="Previous card">‹</button>
            <div className="pick-title">
              <strong>{card.name}</strong>
              <span className="muted small">
                {card.id === deck.commanderId ? 'Commander' : categoryOf(card.typeLine)} · card {index + 1} of {deck.cards.length}
                {list && list !== 'error' && ` · ${list.length} printing${list.length === 1 ? '' : 's'}`}
              </span>
            </div>
            <button className="btn sm" onClick={() => setIndex(Math.min(deck.cards.length - 1, index + 1))}
              disabled={index >= deck.cards.length - 1} aria-label="Next card">›</button>
          </div>

          {pick && canFoil(pick.finishes) && (
            <label className="check">
              <input type="checkbox" checked={pick.foil} onChange={(e) => setFoil(card, e.target.checked)} />
              I'll buy this one foil
            </label>
          )}

          {list === 'error' && (
            <p className="error">Could not load the printings. <button className="btn sm" onClick={() => load(card)}>Retry</button></p>
          )}
          {!list && <div className="spinner" />}
          {list && list !== 'error' && (
            <div className="print-grid">
              {list.map((pr) => {
                const on = pick?.scryfallId === pr.scryfallId;
                return (
                  <button key={pr.scryfallId} className={`print-tile ${on ? 'on' : ''}`} onClick={() => choose(card, pr)} aria-pressed={on}>
                    {pr.image ? <img src={pr.image} alt={`${card.name}, ${pr.setName}`} loading="lazy" /> : <div className="fallback">{pr.setName}</div>}
                    <span className="print-set">{pr.setName}</span>
                    <span className="print-meta">{pr.set.toUpperCase()} · #{pr.number} · {pr.released.slice(0, 4)}</span>
                    {pr.labels.length > 0 && (
                      <span className="print-labels">{pr.labels.map((l) => <span key={l}>{l}</span>)}</span>
                    )}
                    {on && <span className="print-check">✓</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'deck' && (
        <div className="stack">
          {allPicked ? (
            <div className="panel stack">
              <div className="label">Deck total</div>
              {prices ? (
                <>
                  <div className="price-total">{usd(prices.total)}</div>
                  <span className="muted small">
                    Current Scryfall prices in USD for the printings you picked, foil where you marked it.
                    {prices.unpriced > 0 && ` ${prices.unpriced} card${prices.unpriced === 1 ? ' has' : 's have'} no price and ${prices.unpriced === 1 ? 'is' : 'are'} not counted.`}
                  </span>
                </>
              ) : priceError ? <p className="error small">{priceError}</p> : <div className="spinner" style={{ margin: '10px 0' }} />}
            </div>
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              The deck's price appears once every card has a printing. {deck.cards.length - done} to go.
            </p>
          )}

          <div className="deck-rows">
            {deck.cards.map((c, i) => {
              const pk = picks[c.id];
              const price = allPicked && prices ? prices.lines[c.id] : undefined;
              return (
                <div key={c.id} className="deck-row">
                  <button className="deck-row-main" onClick={() => { setIndex(i); setTab('pick'); }}>
                    {pk?.image ? <img src={pk.image} alt="" /> : <span className="thumb-empty" />}
                    <span className="deck-row-text">
                      <span className="name">{c.name}</span>
                      <span className="small muted">
                        {pk ? `${pk.setName} · ${pk.set.toUpperCase()} #${pk.number}${pk.labels.length ? ` · ${pk.labels.join(', ')}` : ''}${pk.foil ? ' · foil' : ''}` : 'No printing yet'}
                      </span>
                    </span>
                  </button>
                  {price !== undefined && <span className="deck-row-price">{price == null ? '—' : usd(price)}</span>}
                </div>
              );
            })}
          </div>

          <div className="panel stack">
            <h2>Decklist export</h2>
            <span className="muted small">Cards with a printing are exported with their set code and collector number, which ManaBox imports.</span>
            <ExportBox projectId={pid} version={JSON.stringify(picks)} />
          </div>
        </div>
      )}
    </main>
  );
}
