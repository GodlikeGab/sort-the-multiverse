/**
 * Prices in Canadian dollars. Scryfall knows market prices in US dollars only, so what is shown is that
 * price at the Bank of Canada's rate of the day (its public Valet service, asked twice a day at the most
 * and kept for when there is no connection). It is not what a shop in Canada asks, and `RateNote` says so.
 */
import { useSyncExternalStore } from 'react';

export interface Rate { /** Canadian dollars for one US dollar. */ cad: number; /** The day it was set. */ day: string }
const KEY = 'stm.rate', URL = 'https://www.bankofcanada.ca/valet/observations/FXUSDCAD/json?recent=1', AGAIN = 12 * 3600_000;
/** The rate when this was written, until the phone has asked for a newer one. */
const FIRST: Rate = { cad: 1.4339, day: '2026-12-24' };

/** A rate that can be one: a slip at the other end must not turn a dollar into a thousand. */
export const rateIn = (o: any): Rate | null => {
  const last = o?.observations?.at?.(-1), cad = Number(last?.FXUSDCAD?.v);
  return cad > 0.8 && cad < 2.5 && /^\d{4}-\d\d-\d\d$/.test(last.d) ? { cad, day: last.d } : null;
};

let rate = FIRST, askedAt = 0, asking = false;
try {
  const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as (Rate & { at: number }) | null;
  if (kept && kept.day >= FIRST.day && kept.cad > 0.8 && kept.cad < 2.5) { rate = { cad: kept.cad, day: kept.day }; askedAt = kept.at; }
} catch { /* the one above */ }
const heard = new Set<() => void>();

async function ask() {
  if (asking || Date.now() - askedAt < AGAIN) return;
  asking = true;
  try {
    const got = rateIn(await (await fetch(URL, { signal: AbortSignal.timeout(20_000) })).json());
    if (!got) return;
    askedAt = Date.now();
    if (got.day >= rate.day) rate = got;
    try { localStorage.setItem(KEY, JSON.stringify({ ...rate, at: askedAt })); } catch { /* asked again next time */ }
    heard.forEach((f) => f());
  } catch { /* offline: the last one stands */ } finally { asking = false; }
}
const listen = (f: () => void) => { heard.add(f); void ask(); return () => { heard.delete(f); }; };

/** The rate of the day; asks for a newer one when a page with prices opens. */
export const useRate = (): Rate => useSyncExternalStore(listen, () => rate);

/** A US price in Canadian dollars. A sum in the thousands goes without cents. */
export function money(usd: number): string {
  const n = usd * rate.cad, d = n >= 1000 ? 0 : 2;
  return `$${n.toLocaleString('en-CA', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
}
export const toUsd = (cad: number) => cad / rate.cad;
export const toCad = (usd: number) => usd * rate.cad;
export const rateDay = (r: Rate) => new Date(`${r.day}T12:00`).toLocaleDateString('en-CA', { month: 'long', day: 'numeric' });
