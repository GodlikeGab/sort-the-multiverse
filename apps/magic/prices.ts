/**
 * What cards that are yours are worth: Scryfall's market price of each printing (in US dollars; money.ts
 * shows them in Canadian ones), asked for 75 at a time, kept on the phone and asked for again after a
 * day. Only for decks and cards of the collection: no card still to decide ever has a price (CLAUDE.md).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { get, put } from '../../shared/db';
import type { PrintingPick } from './api';
import { fetchAny, pricesIn, type Prices } from './scryfall';

/** A card with how many there are of it, in the printing it has; without one, in the one Scryfall shows for it. */
export interface Priced { id: string; n: number; pick?: PrintingPick }
type Kept = Record<string, [at: number, usd: number | null, foil: number | null, etched: number | null]>;
const COL = 'cache:magic', ID = 'prices', FOR = 20 * 3600_000;
const keyOf = (c: Priced) => c.pick?.scryfallId ?? `o:${c.id}`;

let kept: Kept | null = null;
const read = async () => { kept ??= (await get<{ of: Kept }>(COL, ID).catch(() => null))?.of ?? {}; return kept; };

/** The price of one printing, foil or not, in US dollars. */
export const priceIn = (p: Prices, foil?: boolean): number | null => (foil ? p.usdFoil ?? p.usdEtched : p.usd ?? p.usdFoil ?? p.usdEtched);
const priceOf = (all: Kept, c: Priced): number | null | undefined => {
  const x = all[keyOf(c)];
  return x && priceIn({ usd: x[1], usdFoil: x[2], usdEtched: x[3] }, c.pick?.foil);
};
export interface Worth { usd: number; /** Cards the market has no price for. */ none: number; /** Cards whose price has not come yet. */ open: number }
export function worthOf(all: Kept, cards: Priced[]): Worth {
  const w: Worth = { usd: 0, none: 0, open: 0 };
  for (const c of cards) {
    const p = priceOf(all, c);
    if (p === undefined) w.open += c.n; else if (p === null) w.none += c.n; else w.usd += p * c.n;
  }
  return w;
}

/** Asks for what is missing or a day old, a part at a time. */
async function renew(cards: Priced[], heard: () => void) {
  const all = await read(), old = Date.now() - FOR;
  const keys = [...new Set(cards.map(keyOf))].filter((k) => !((all[k]?.[0] ?? 0) > old));
  for (let i = 0; i < keys.length; i += 75) {
    const part = keys.slice(i, i + 75);
    const got = await fetchAny(part.map((k) => (k.startsWith('o:') ? { oracle_id: k.slice(2) } : { id: k })));
    const at = Date.now(), by = new Map<string, Prices>();
    for (const c of got) { by.set(c.id, pricesIn(c)); by.set(`o:${c.oracle_id ?? c.card_faces?.[0]?.oracle_id}`, pricesIn(c)); }
    for (const k of part) { const p = by.get(k); all[k] = p ? [at, p.usd, p.usdFoil, p.usdEtched] : all[k] ? [at, all[k][1], all[k][2], all[k][3]] : [at, null, null, null]; }
    heard();
  }
  if (keys.length) await put(COL, { id: ID, at: Date.now(), of: all });
}

/** The prices of these cards: at once as last seen, then as they are today. `failed` when they could not be asked for. */
export function usePrices(cards: Priced[] | undefined) {
  const [seen, setSeen] = useState(0), [failed, setFailed] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const sign = useMemo(() => cards?.map(keyOf).sort().join(), [cards]);
  useEffect(() => {
    if (!cards) return;
    const heard = () => { if (alive.current) setSeen((n) => n + 1); };
    void read().then(heard).then(() => renew(cards, heard)).then(() => alive.current && setFailed(false)).catch(() => alive.current && setFailed(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sign]);
  return useMemo(() => {
    const all = kept ?? {};
    return { ready: !!kept, failed, worth: (cs: Priced[]) => worthOf(all, cs), one: (c: Priced) => priceOf(all, c) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, failed]);
}
