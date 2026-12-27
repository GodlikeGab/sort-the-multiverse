import { useEffect, useRef, useState } from 'react';
import { Trouble, Wait } from '../../../shared/bits';
import { api, type Card } from '../api';
import { money, rateDay, useRate } from '../money';
import { labelLine, type Printing } from '../scryfall';

/** What the figures are: always beside them. */
export function RateNote({ also }: { also?: string }) {
  const r = useRate();
  return <p className="small faint">Canadian dollars at the rate of {rateDay(r)} ({r.cad.toFixed(2)}), from US market prices on Scryfall. A shop here may ask something else.{also && ` ${also}`}</p>;
}

/** What a printing costs, the plain one first: "$3.10", "foil $5.00". Empty where the market has no price for it. */
export function pricesOf({ prices: p }: Printing): string[] {
  return [p.usd != null && money(p.usd), p.usdFoil != null && `foil ${money(p.usdFoil)}`, p.usdEtched != null && `etched ${money(p.usdEtched)}`].filter((x): x is string => !!x);
}
const least = ({ prices: p }: Printing) => Math.min(...[p.usd, p.usdFoil, p.usdEtched].map((x) => x ?? Infinity));

/**
 * Every printing of a card on a ledge, the newest first, its market price on the tag under it; a tap takes
 * it in the hand. Only here, for whoever asks for a card's details, and in the printing picker: no list,
 * count or card to decide shows a price.
 */
export function Prints({ card, inHand, onShow }: { card: Card; /** The printing whose picture is shown. */ inHand: string | null; onShow: (p: Printing) => void }) {
  const [list, setList] = useState<Printing[] | 'error' | null>(null);
  const [tries, setTries] = useState(0);
  const row = useRef<HTMLDivElement>(null);
  useRate();

  useEffect(() => {
    let alive = true;
    setList(null);
    // The sheet is still coming up: what arrives sooner waits for it.
    void Promise.all([api.printingsOf(card.id), new Promise((ok) => setTimeout(ok, 380))])
      .then(([l]) => alive && setList(l)).catch(() => alive && setList('error'));
    return () => { alive = false; };
  }, [card.id, tries]);

  const low = Array.isArray(list) ? list.reduce<Printing | null>((a, p) => (least(p) < (a ? least(a) : Infinity) ? p : a), null) : null;
  const toLow = () => {
    const el = row.current?.querySelector<HTMLElement>(`[data-id="${low!.scryfallId}"]`);
    if (!el || !row.current) return;
    row.current.scrollTo({ left: el.offsetLeft - (row.current.clientWidth - el.offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    el.classList.remove('look');
    void el.offsetWidth;
    el.classList.add('look');
  };

  return (
    <section className="prints">
      <h2>Printings</h2>
      {list === 'error' && <Trouble onRetry={() => setTries((n) => n + 1)}>The printings aren’t loading right now.</Trouble>}
      {list !== 'error' && <>
        <p className="small muted">{list ? <>{list.length} printing{list.length === 1 ? '' : 's'}{low && list.length > 1 && <>, from <button type="button" className="link-btn" onClick={toLow} aria-label={`The cheapest, ${money(least(low))}`}>{money(least(low))}</button></>}</> : '\u00a0'}</p>
        <div className="ledge tagged">
          <div className="ledge-stone" aria-hidden />
          {!list ? <Wait as="cards" n={3} /> : <div className="ledge-cards" ref={row}>
            {list.map((p) => {
              const [first, ...rest] = pricesOf(p), on = inHand === p.scryfallId;
              return (
                <button key={p.scryfallId} type="button" data-id={p.scryfallId} className={`print ${on ? 'held' : ''}`} aria-pressed={on} aria-label={`${p.setName}, number ${p.number}, ${p.released.slice(0, 4)}, ${[first ?? 'no price', ...rest].join(', ')}`} onClick={() => onShow(p)}>
                  {p.image ? <img src={p.image} alt="" loading="lazy" /> : <span className="plain-card">{p.setName}</span>}
                  <span className="tag">{first ? <b>{first}</b> : <em>No price</em>}{rest.map((x) => <small key={x}>{x}</small>)}</span>
                  <strong>{p.setName}</strong>
                  <span>{p.set.toUpperCase()} {p.number}, {p.released.slice(0, 4)}</span>
                  {p.labels.length > 0 && <span>{labelLine(p.labels)}</span>}
                </button>
              );
            })}
          </div>}
        </div>
        <RateNote />
      </>}
    </section>
  );
}
