import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Trouble, Wait } from '../../../shared/bits';
import { useCollection } from '../../../shared/db';
import { money, useRate } from '../money';
import { OWNED, type Owned } from '../owned';
import { pricesIn, searchPage, ScryfallError, toCard } from '../scryfall';
import { ask, askOf, bestFirst, isPlain, type Ask } from '../search';
import { CardTile } from './CardModal';
import { LookSheet } from './LookSheet';

interface Got { q: string; cards: any[]; total: number; next: string | null; ignored: string[] }
export interface Hunt { got: Got | null; busy: boolean; error: ScryfallError | Error | null; more: () => void; again: () => void }

const keyOf = (a: Ask) => `${askOf(a)}|${a.order}|${a.show}|${a.extras ? 1 : 0}`;
/** The answer to a search, page after page as one goes on. What was found last stays until the next answer is there. */
export function useHunt(a: Ask | null): Hunt {
  const [got, setGot] = useState<Got | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [busy, setBusy] = useState(false);
  const [tries, setTries] = useState(0);
  const key = a && askOf(a) ? keyOf(a) : '', turn = useRef(0), loading = useRef(false);
  useEffect(() => {
    const me = ++turn.current;
    loading.current = false;
    setError(null);
    if (!key) { setGot(null); setBusy(false); return; }
    setBusy(true);
    ask(a!).then((p) => {
      if (me !== turn.current) return;
      const best = a!.order === 'best' && a!.show === 'cards' && a!.text && isPlain(a!.text);
      setGot({ q: key, cards: best ? bestFirst(a!.text, p.cards) : p.cards, total: p.total, next: p.next, ignored: p.warnings });
      setBusy(false);
    }).catch((e) => { if (me === turn.current) { setError(e); setGot(null); setBusy(false); } });
    return () => { turn.current++; };
  }, [key, tries]); // eslint-disable-line react-hooks/exhaustive-deps
  const more = () => {
    if (!got?.next || loading.current) return;
    const me = turn.current;
    loading.current = true;
    searchPage(got.next).then((p) => { if (me === turn.current) setGot((g) => g && { ...g, cards: [...g.cards, ...p.cards], next: p.next }); })
      .catch(() => { if (me === turn.current) setGot((g) => g && { ...g, next: null }); })
      .finally(() => { if (me === turn.current) loading.current = false; });
  };
  return { got, busy, error, more, again: () => setTries((n) => n + 1) };
}

const PART = 60;
/** What a search found, three beside each other. A tap opens a card; what is yours says so; each printing says which it is, with its price. */
export function Found({ hunt, show, prices, onAsk, none }: { /** Stands right on its page: the card's sheet lies over everything. */ hunt: Hunt; show: Ask['show']; /** Prices under the cards, where they are what one looks for. */ prices?: boolean; onAsk?: (a: Ask) => void; none?: ReactNode }) {
  const { got, error, more } = hunt;
  const [n, setN] = useState(PART);
  const [open, setOpen] = useState<any | null>(null);
  const rows = useCollection<Owned>(OWNED);
  useRate();
  const mine = useMemo(() => { const m = new Map<string, number>(); for (const o of rows ?? []) { m.set(o.card, (m.get(o.card) ?? 0) + o.n); const p = o.pick.scryfallId; m.set(p, (m.get(p) ?? 0) + o.n); } return m; }, [rows]);
  useEffect(() => setN(PART), [got?.q]);
  const go = useRef(() => {});
  go.current = () => { if (got && n < got.cards.length) setN((k) => k + PART); else more(); };
  const end = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const io = new IntersectionObserver((s) => { if (s.some((e) => e.isIntersecting)) go.current(); }, { rootMargin: '1200px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (error) return <Trouble onRetry={hunt.again}>{error instanceof ScryfallError && error.status === 400 ? 'Scryfall doesn’t understand this search.' : 'The cards aren’t loading right now.'}</Trouble>;
  if (!got) return <Wait as="cards" n={9} />;
  if (!got.total) return <>{none}</>;
  const said = show !== 'cards' || prices;
  return (
    <>
      <div className={`card-wall found ${said ? 'owned-wall' : ''} ${hunt.busy ? 'waiting' : ''}`}>
        {got.cards.slice(0, n).map((raw) => {
          const card = toCard(raw), k = mine.get(show === 'cards' ? card.id : raw.id) ?? 0;
          if (!said) return <CardTile key={raw.id} card={card} badge={k ? `${k} yours` : undefined} kind={k ? 'keep' : undefined} onClick={() => setOpen(raw)} />;
          const p = pricesIn(raw), usd = p.usd ?? p.usdFoil ?? p.usdEtched;
          const price = usd == null ? 'No price' : money(usd), which = `${raw.set.toUpperCase()} ${raw.collector_number}`;
          return (
            <button key={raw.id} type="button" className="owned-card" onClick={() => setOpen(raw)} aria-label={[card.name, show !== 'cards' && which, price, k && `${k} yours`].filter(Boolean).join(', ')}>
              <span className="tile">{card.images.normal ? <img src={card.images.normal} alt="" loading="lazy" /> : <span className="plain-card">{card.name}</span>}{k > 0 && <span className="badge keep">{k} yours</span>}</span>
              <b>{price}</b>{show !== 'cards' && <small>{which}</small>}
            </button>
          );
        })}
      </div>
      {(n < got.cards.length || got.next) && <span key={`${n} ${got.cards.length}`} ref={end} className="more-below" />}
      {open && <LookSheet raw={open} onClose={() => setOpen(null)} onAsk={onAsk} />}
    </>
  );
}
