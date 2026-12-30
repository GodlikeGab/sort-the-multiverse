import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CountPill, daysTo, Gone, None, Trouble, Wait } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { TONGUE } from '../../../shared/day';
import { usePull } from '../../../shared/pull';
import { CardTile } from '../components/CardModal';
import { Light, Stack } from '../components/Deck';
import { Found, useHunt } from '../components/Found';
import { LookSheet } from '../components/LookSheet';
import { flamesOf, OnMold, SetSign } from '../components/Mold';
import { useLine } from '../components/Timeline';
import { useLoad } from '../load';
import { money, rateDay, useRate } from '../money';
import { localToday } from '../news';
import { emptyBuilder } from '../query';
import { toCard } from '../scryfall';
import { allSets, emptyAsk, keepAsk, type Ask, type SetFact } from '../search';
import { faceOf, partsOf, saleCards, type Sale, type Shown } from '../timeline';
import { atColon } from './MagicNews';
import { Pic } from '../components/Pic';

const long = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(TONGUE, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
/** A search begun here goes on in Search. */
function useSearch() {
  const nav = useNavigate();
  return (a: Ask) => { keepAsk(a); nav('/magic/search'); };
}

/** As on Sparks: the mold fills over the last hundred days, over a fire; once it is out it is full and the fire has gone down. */
const ripe = (date: string) => { const n = Math.max(0, daysTo(date)); return { lit: Math.max(0, 100 - n), burn: n ? [] : undefined, high: 0.3 }; };

const BACK = <Link to="/magic/news" className="back-link">‹ Sparks</Link>;

/** The cards of a set: each once, the last revealed first while it is still coming, or every printing. */
export function SetPage() {
  const code = useParams().code ?? '', sets = useLoad<SetFact[]>(allSets), [params, setParams] = useSearchParams(), search = useSearch();
  const parts = useMemo(() => partsOf(sets.data ?? [], code), [sets.data, code]), part = parts.find((p) => p.code === params.get('of')) ?? parts[0];
  const show = params.get('show') === 'prints' ? 'prints' as const : 'cards' as const, coming = !!part && part.date > localToday();
  const a = useMemo(() => (part ? emptyAsk({ b: { ...emptyBuilder(), sets: part.code }, order: coming ? 'shown' : 'set', show }) : null), [part, coming, show]);
  const hunt = useHunt(a), total = hunt.got?.total;
  const turn = (k: string, v: string | null) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p, { replace: true }); };
  usePull(async () => { await sets.again(); hunt.again(); });
  if (sets.error && !sets.data) return <main className="page">{BACK}<Trouble onRetry={sets.retry}>The set isn’t loading right now.</Trouble></main>;
  if (!sets.data) return <main className="page">{BACK}<Wait as="cards" n={9} /></main>;
  if (!part) return <Gone to="/magic/news" back="To the news" ico="cards">This set isn’t known.</Gone>;
  const set = parts[0], short = (p: SetFact) => (p === set ? 'Main set' : p.name.startsWith(`${set.name} `) ? p.name.slice(set.name.length + 1) : p.name);
  return (
    <main className="page cards-page set-page">
      {BACK}
      <header className="set-hero">
        {set.icon && <OnMold {...ripe(set.date)}><SetSign src={set.icon} /></OnMold>}
        <h1>{atColon(set.name)}</h1>
        <p className="muted">{long(set.date)}</p>
        <CountPill date={set.date} />
      </header>
      <Crown name={set.name} />
      {parts.length > 1 && <div className="chips parts" role="group" aria-label="Parts of the set">{parts.map((p) => <button key={p.code} type="button" className={`chip ${p === part ? 'on' : ''}`} aria-pressed={p === part} onClick={() => turn('of', p === set ? null : p.code)}>{short(p)}</button>)}</div>}
      <div className="seg" role="group" aria-label="Show">
        <button type="button" className={show === 'cards' ? 'on' : ''} aria-pressed={show === 'cards'} onClick={() => turn('show', null)}>{coming ? 'Cards revealed' : 'Cards'}</button>
        <button type="button" className={show === 'prints' ? 'on' : ''} aria-pressed={show === 'prints'} onClick={() => turn('show', 'prints')}>All prints</button>
      </div>
      <p className="small muted mid-line tally" role="status">{hunt.busy ? 'Looking…' : total ? `${total.toLocaleString()} ${show === 'cards' ? 'card' : 'printing'}${total === 1 ? '' : 's'}${coming ? ' so far' : ''}` : '\u00a0'}</p>
      {!!total && total > 30 && a && <button type="button" className="btn ghost sm sift" onClick={() => search(a)}><i className="ink" data-ico="sliders" aria-hidden />Filter these cards</button>}
      <Found hunt={hunt} show={show} onAsk={search} none={<None ico="cards">No card revealed yet</None>} />
    </main>
  );
}

/** One Secret Lair sale: its day, its drops, and the cards in each with their own art. */
export function DropPage() {
  const slug = useParams().slug ?? '', { w, again } = useLine(), sale = w?.sales.find((s) => s.slug === slug);
  usePull(again);
  if (!w) return <main className="page">{BACK}<Wait as="cards" n={6} /></main>;
  if (!sale) return <Gone to="/magic/news" back="To the news" ico="cards">This sale isn’t known.</Gone>;
  return <Drops key={sale.slug} sale={sale} />;
}
function Drops({ sale }: { sale: Sale }) {
  const load = useMemo(() => () => saleCards(sale), [sale]), cards = useLoad<Shown[][]>(load), [open, setOpen] = useState<any | null>(null), search = useSearch();
  const rate = useRate();
  const lead = cards.data?.flat().find((x) => faceOf(x)), face = lead && (lead.face ?? (lead.raw && (toCard(lead.raw).images.large ?? toCard(lead.raw).images.normal))), today = localToday(), priced = sale.drops.some((d) => d.usd || d.foil);
  return (
    <main className="page cards-page drop-page">
      {BACK}
      {face && lead?.raw && <Light src={face} colors={lead.raw.color_identity ?? []} />}
      <header className="set-hero">
        <OnMold {...ripe(sale.date)} burn={face ? flamesOf(lead?.raw?.color_identity) : undefined}><span className="lead-card"><Stack art={face ?? null} /></span></OnMold>
        <h1>{sale.title}</h1>
        <p className="muted">{sale.date > today ? 'Opens' : sale.date === today ? 'Opens today,' : 'Opened'} {long(sale.date)}</p>
        <CountPill date={sale.date} />
      </header>
      <Crown name={sale.title} />
      {cards.error && !cards.data && <Trouble onRetry={cards.retry}>The cards aren’t loading right now.</Trouble>}
      {sale.drops.map((d, i) => (
        <section key={d.name} className="drop">
          {(sale.drops.length > 1 || d.name !== sale.title) && <h2 className="sec-head">{d.name}</h2>}
          {(d.usd || d.foil) && <p className="small muted mid-line">{[d.usd && money(d.usd), d.foil && `${money(d.foil)} in foil`].filter(Boolean).join(', ')}</p>}
          {!cards.data && !cards.error && <Wait as="cards" n={Math.min(6, d.cards.length)} />}
          {cards.data?.[i] && <div className="card-wall">{cards.data[i].map((x, k) => (x.raw && !x.face
            ? <CardTile key={k} card={toCard(x.raw)} onClick={() => setOpen(x.raw)} />
            : <button key={k} type="button" className="tile" disabled={!x.raw} aria-label={x.as ? `${x.name}, here ${x.as}` : x.name} onClick={() => setOpen(x.raw)}><Pic src={x.face} name={x.name} /></button>))}</div>}
        </section>
      ))}
      {sale.live && !sale.drops.length && <None ico="cards">Its cards aren’t listed yet</None>}
      {priced && <p className="small faint mid-line price-note">Wizards’ own prices, in Canadian dollars at the rate of {rateDay(rate)}. Shipping and duties are not in them.</p>}
      <a className="btn wide-btn" href="https://secretlair.wizards.com/" target="_blank" rel="noreferrer">The Secret Lair store</a>
      {open && <LookSheet raw={open} onClose={() => setOpen(null)} onAsk={search} />}
    </main>
  );
}
