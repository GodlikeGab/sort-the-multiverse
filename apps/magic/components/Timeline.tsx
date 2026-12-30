import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CountPill, daysTo, Trouble, Wait } from '../../../shared/bits';
import { TONGUE } from '../../../shared/day';
import { useLoad } from '../load';
import { localToday } from '../news';
import { allSets, type SetFact } from '../search';
import { known, stopsOf, told, yearNow, type Sale, type Stop } from '../timeline';
import type { Ahead } from '../wizards';

interface Known { ahead: Ahead[]; sales: Sale[] }
/** Every set there is, and what Wizards told: first what is known, then what is new. */
export function useLine() {
  const sets = useLoad<SetFact[]>(allSets), [w, setW] = useState<Known | null>(null);
  useEffect(() => { let alive = true; void known().then((k) => alive && setW((x) => x ?? k)); return () => { alive = false; }; }, []);
  useEffect(() => {
    if (!sets.data && !sets.error) return;
    let alive = true;
    void told(sets.data ?? []).then((k) => alive && setW(k));
    return () => { alive = false; };
  }, [sets.data, sets.error]);
  const { again: setsAgain, retry, error, data } = sets;
  const again = useCallback(async () => { await setsAgain(); setW(await told(data ?? [], true)); }, [setsAgain, data]);
  return { every: data, w, error, retry, again };
}

const FIRST = 1993, KINDS = [['all', 'Everything'], ['set', 'Sets'], ['sale', 'Secret Lair']] as const;
const md = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(TONGUE, { month: 'short', day: 'numeric' });

function Row({ s, today, lair }: { s: Stop; today: string; lair?: string | null }) {
  const past = s.kind !== 'open' && s.date <= today, icon = s.kind === 'sale' ? lair : s.icon, soon = s.kind !== 'open' && s.date >= today && daysTo(s.date) < 60;
  const inside = <>
    <span className="when">{s.when ?? md(s.date)}{soon && <CountPill date={s.date} />}</span>
    <span className="stop-dial">{icon ? <img src={icon} alt="" loading="lazy" /> : s.kind === 'sale' ? <i className="ink" data-ico="cards" aria-hidden /> : <b aria-hidden>?</b>}</span>
    <span className="what"><strong>{s.name}</strong>{s.note && <small>{s.note}</small>}</span>
  </>;
  return <li className={`${s.kind} ${past ? 'past' : ''}`}>{s.to ? <Link className="stop" to={s.to}>{inside}</Link> : <span className="stop">{inside}</span>}</li>;
}

/** Before today, this many stay in sight; the rest of the year so far is behind a tap. */
const BEFORE = 2;
/** A year of Magic along one groove, lit as far as the year has come: sets as large stones, Secret Lair sales as small ones, a question mark where nothing is told yet. */
export function Timeline({ sets, w, counts, error, retry }: { sets: SetFact[] | null; w: Known | null; counts: Map<string, number>; error?: string | null; retry?: () => void }) {
  const today = localToday(), [params, setParams] = useSearchParams();
  // In the address, so that coming back from a set finds the year as it was left.
  const picked = Number(params.get('year')) || null, whole = params.has('whole'), kind = KINDS.find(([k]) => k === params.get('of'))?.[0] ?? 'all';
  const turn = (x: Record<string, string | null>) => { const p = new URLSearchParams(params); for (const [k, v] of Object.entries(x)) { if (v) p.set(k, v); else p.delete(k); } setParams(p, { replace: true, preventScrollReset: true }); };
  const start = useMemo(() => (sets && w ? yearNow(sets, w, today) : Number(today.slice(0, 4))), [sets, w, today]), year = picked ?? start;
  const all = useMemo(() => (sets && w ? stopsOf(year, sets, w, today, counts) : []), [year, sets, w, today, counts]);
  const last = useMemo(() => Math.max(start, ...(sets ?? []).map((s) => Number(s.date.slice(0, 4)) || 0), ...(w?.ahead ?? []).map((a) => Number(a.date.slice(0, 4)))), [sets, w, start]);
  if (error && !sets) return <Trouble onRetry={retry}>The timeline isn’t loading right now.</Trouble>;
  if (!sets || !w) return <Wait as="list" n={5} />;
  const lair = sets.find((s) => s.code === 'sld')?.icon, now = today.startsWith(`${year}-`);
  const seen = all.filter((s) => kind === 'all' || (kind === 'sale' ? s.kind === 'sale' : s.kind !== 'sale')), done = seen.filter((s) => s.kind !== 'open' && s.date < today).length;
  const hidden = now && !whole && done < seen.length ? Math.max(0, done - BEFORE) : 0, shown = seen.slice(hidden > 1 ? hidden : 0);
  const go = (y: number) => turn({ year: String(y), whole: null });
  const at = shown.findIndex((s) => s.date >= today), mark = now && <li key="today" className="today"><span className="stop"><span className="when">{md(today)}</span><i aria-hidden /><span className="what">Today</span></span></li>;
  return (
    <section className="timeline">
      <div className="year-nav">
        <button type="button" className="pebble" aria-label={`${year - 1}`} disabled={year <= FIRST} onClick={() => go(year - 1)}><i className="chev go back" aria-hidden /></button>
        <b className="figure" role="status">{year}</b>
        <button type="button" className="pebble" aria-label={`${year + 1}`} disabled={year >= last} onClick={() => go(year + 1)}><i className="chev go" aria-hidden /></button>
      </div>
      <div className="seg" role="group" aria-label="What the timeline shows">{KINDS.map(([k, name]) => <button key={k} type="button" className={kind === k ? 'on' : ''} aria-pressed={kind === k} onClick={() => turn({ of: k === 'all' ? null : k })}>{name}</button>)}</div>
      {hidden > 1 && <button type="button" className="btn ghost sm earlier" onClick={() => turn({ whole: '1' })}>{hidden} earlier this year</button>}
      {seen.length ? <ol className="line" key={`${year}${kind}`}>
        {shown.map((s, i) => [i === at && mark, <Row key={s.key} s={s} today={today} lair={lair} />])}
        {at < 0 && mark}
      </ol> : <p className="small muted mid-line none-yet">{kind === 'sale' ? (year < 2019 ? 'Secret Lair began in 2019' : `No sale told for ${year} yet`) : `Nothing told for ${year} yet`}</p>}
    </section>
  );
}
