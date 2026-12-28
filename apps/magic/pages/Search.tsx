import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { None } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { useDebounced } from '../../../shared/hooks';
import { Modal, useSheetClose } from '../../../shared/Modal';
import { say } from '../../../shared/say';
import { api } from '../api';
import { Light, Stack } from '../components/Deck';
import { Found, useHunt, type Hunt } from '../components/Found';
import { LookSheet } from '../components/LookSheet';
import { SearchBuilder, useFacts } from '../components/SearchBuilder';
import { OracleText } from '../components/Mana';
import { flamesOf, OnMold } from '../components/Mold';
import { decks, forging, precons, sideDecks } from '../decks';
import { emptyBuilder, type Builder } from '../query';
import { toCard } from '../scryfall';
import { askOf, criteria, emptyAsk, forget, hints, isEmpty, isPlain, keepAsk, lastAsk, meant, ORDERS, pastAsks, randomCard, remember, rest, SHOWS, titleOf, type Ask, type Hint, type Show } from '../search';

type Own = { name: string; note: string; to: string; also?: string };
/** Your projects and decks, and every deck sold ready-made, by name. */
async function decksByName(): Promise<Own[]> {
  const [ps, ds, pre, side] = await Promise.all([api.projects(), decks.all(), precons().catch(() => []), sideDecks().catch(() => [])]);
  return [
    ...ps.map((p) => ({ name: p.name, note: 'your project', to: `/magic/projects/${p.id}`, also: p.commander?.name })),
    ...ds.map((x) => ({ name: x.deck.name, note: 'your deck', to: forging(x.deck) ? `/magic/projects/deck/${x.deck.id}` : `/magic/collection/deck/${x.deck.id}`, also: x.deck.leaders.map((l) => x.of.get(l)?.name ?? '').join(' ') })),
    ...pre.map((p) => ({ name: p.name, note: 'precon', to: `/magic/collection/new?way=precon&find=${encodeURIComponent(p.name)}`, also: p.leaders.join(' ') })),
    ...side.map((p) => ({ name: p.name, note: p.kind ?? 'deck', to: `/magic/collection/new?way=other&find=${encodeURIComponent(p.name)}` })),
  ];
}

/** Every criterion there is, over the search it changes; the button at its foot says how many cards that leaves. */
function Filters({ a, hunt, onChange, onClose }: { a: Ask; hunt: Hunt; onChange: (b: Builder, extras?: boolean) => void; onClose: () => void }) {
  return <Modal onClose={onClose}><Inside a={a} hunt={hunt} onChange={onChange} /></Modal>;
}
function Inside({ a, hunt, onChange }: { a: Ask; hunt: Hunt; onChange: (b: Builder, extras?: boolean) => void }) {
  const close = useSheetClose(), n = hunt.got?.total;
  return (
    <div className="search-sheet">
      <h2 className="mid-line">Filters</h2>
      <SearchBuilder wide value={a.b} onChange={(b) => onChange(b)} />
      <label className="check extras"><input type="checkbox" checked={!!a.extras} onChange={(e) => onChange(a.b, e.target.checked)} />Tokens and emblems too</label>
      <div className="sheet-foot">
        <button type="button" className="btn" disabled={isEmpty({ ...a, text: '' }) && !a.extras} onClick={() => onChange(emptyBuilder(), false)}>Clear</button>
        <button type="button" className="btn primary" onClick={close}>{isEmpty(a) ? 'Close' : hunt.error ? 'See what’s wrong' : hunt.busy || n == null ? 'Counting…' : n ? `Show ${n.toLocaleString()}` : 'No card fits'}</button>
      </div>
    </div>
  );
}

/** Nothing was found: the card meant, or the same words looked for on the cards themselves. */
function Nothing({ a, onAsk }: { a: Ask; onAsk: (a: Ask) => void }) {
  const [close, setClose] = useState<string | null>(null);
  const text = a.text.trim(), words = !!text && isPlain(text);
  useEffect(() => {
    setClose(null);
    if (!words) return;
    let alive = true;
    void meant(text).then((c) => alive && setClose(c));
    return () => { alive = false; };
  }, [text, words]);
  return (
    <div className="nope">
      <None ico="search">{words && isEmpty({ ...a, text: '' }) ? 'No card by that name' : 'No card fits all of it'}</None>
      {close && <button type="button" className="btn wide-btn" onClick={() => onAsk({ ...a, text: close })}>Did you mean {close}?</button>}
      {words && <button type="button" className="btn wide-btn" onClick={() => onAsk({ ...a, text: '', b: { ...a.b, oracle: text, loose: true } })}>Look for it in the rules text</button>}
    </div>
  );
}

/**
 * All of Magic: a name, or anything Scryfall can be asked. What is typed may mean more than a name ("goblin",
 * "Rebecca Guay", a set, a deck of yours): that is offered over the cards, and becomes a criterion with a tap.
 */
export default function Search() {
  const [params, setParams] = useSearchParams(), nav = useNavigate();
  const [a, setA] = useState<Ask>(() => { const q = params.get('q'); return q ? emptyAsk({ text: q }) : lastAsk(); });
  const [filters, setFilters] = useState(false);
  const [random, setRandom] = useState<any | null>(null);
  const [held, setHeld] = useState(false);
  const [busy, setBusy] = useState(false);
  const [past, setPast] = useState(pastAsks);
  const [own, setOwn] = useState<Own[]>([]);
  const field = useRef<HTMLInputElement>(null);
  const text = useDebounced(a.text, 420);
  const asked = useMemo<Ask>(() => ({ ...a, text: a.text.trim() ? text : '' }), [a, text]);
  const short = asked.text.trim().length === 1 && isEmpty({ ...asked, text: '' });
  const hunt = useHunt(short ? null : asked);
  const f = useFacts(true), setName = useMemo(() => { const m = new Map(f?.sets.map((s) => [s.code, s.name])); return (c: string) => m.get(c.toLowerCase()) ?? (c.startsWith('b:') ? `${f?.sets.find((s) => s.blockCode === c.slice(2))?.block ?? c.slice(2).toUpperCase()} block` : c.toUpperCase()); }, [f]);
  const says = criteria(a.b, setName), near = useMemo(() => hints(a.text, f, own), [a.text, f, own]);
  const blank = isEmpty(a);

  useEffect(() => { void decksByName().then(setOwn).catch(() => {}); }, []);
  useEffect(() => { if (params.get('q')) setParams({}, { replace: true }); }, [params, setParams]);
  useEffect(() => keepAsk(a), [a]);
  // Worth remembering once it found something and stood for a moment.
  useEffect(() => {
    if (!hunt.got?.total || short) return;
    const t = window.setTimeout(() => { remember(asked); setPast(pastAsks()); }, 2500);
    return () => window.clearTimeout(t);
  }, [hunt.got?.q]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (x: Ask) => { setA(x); window.scrollTo({ top: 0 }); };
  const take = (h: Hint) => {
    if (h.to) { nav(h.to); return; }
    setA((x) => ({ ...x, text: rest(x.text, h), b: h.set!(x.b) }));
    field.current?.focus({ preventScroll: true });
  };
  const turnUp = async () => {
    setBusy(true);
    await randomCard().then((c) => { setRandom(c); setHeld(true); }).catch((e: Error) => say(e.message));
    setBusy(false);
  };
  const total = hunt.got?.total, count = blank || short || total == null ? null : `${total.toLocaleString()} ${a.show === 'cards' ? 'card' : a.show === 'art' ? 'artwork' : 'printing'}${total === 1 ? '' : 's'}`;
  const face = random ? toCard(random).images : null;

  return (
    <main className="page cards-page search-page">
      {blank && face?.normal && <Light src={face.normal} colors={random.color_identity ?? []} />}
      <h1>Search</h1>
      <div className="find-row">
        <label className="find-box"><i className="ink" data-ico="search" aria-hidden /><input ref={field} className="input" type="search" value={a.text} placeholder="Anything in Magic" aria-label="Search all of Magic" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="search" onChange={(e) => setA({ ...a, text: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /></label>
        <button type="button" className={`pebble ${says.length ? 'on' : ''}`} aria-label={says.length ? `Filters, ${says.length} chosen` : 'Filters'} onClick={() => setFilters(true)}><i className="ink" data-ico="sliders" aria-hidden />{says.length > 0 && <b>{says.length}</b>}</button>
      </div>
      <Crown name="Search" note={count ?? undefined} />
      {near.length > 0 && <div className="type-bar hints" role="group" aria-label="It could also mean">{near.map((h) => <button key={h.key} type="button" className="type-chip" onMouseDown={(e) => e.preventDefault()} onClick={() => take(h)}>{h.icon && <img className="set-icon" src={h.icon} alt="" />}{h.name}<span>{h.note}</span></button>)}</div>}
      {says.length > 0 && <div className="chips asked" role="group" aria-label="Filters chosen">{says.map((c) => <button key={c.key} type="button" className="chip on" aria-label={`Take away: ${c.says}`} onClick={() => setA({ ...a, b: c.off(a.b) })}><span><OracleText text={c.says} /></span><i className="ink" data-ico="cross" aria-hidden /></button>)}</div>}

      {blank || short ? <>
        <section className="lead turn-up">
          <button type="button" className="bare-btn" aria-label={random ? `Read ${random.name}` : 'Turn up a random card'} disabled={busy} onClick={() => (random ? setHeld(true) : void turnUp())}><OnMold lit={null} burn={face ? flamesOf(random.color_identity) : []} high={face ? 0.5 : 0.3}><span className="lead-card"><Stack art={face?.large ?? face?.normal ?? null} /></span></OnMold></button>
          <button type="button" className="btn" disabled={busy} onClick={() => void turnUp()}><i className="ink" data-ico="shuffle" aria-hidden />{random ? 'Another card' : 'A random card'}</button>
        </section>
        {past.length > 0 && <>
          <h2 className="sec-head">Last searches</h2>
          <div className="rows">{past.map((x) => <button key={askOf(x) + x.show} type="button" className="deck-row past" onClick={() => go(x)}><strong>{titleOf(x, setName)}</strong><i className="chev go" aria-hidden /></button>)}</div>
          <button type="button" className="btn ghost sm forget" onClick={() => { forget(); setPast([]); }}>Forget them</button>
        </>}
      </> : <>
        <div className="duo">
          <label><span>Order</span><select value={a.order} onChange={(e) => setA({ ...a, order: e.target.value })}>{ORDERS.map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select></label>
          <label><span>Show</span><select value={a.show} onChange={(e) => setA({ ...a, show: e.target.value as Show })}>{SHOWS.map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select></label>
        </div>
        <p className="small muted mid-line tally" role="status" data-roll>{hunt.busy ? 'Looking…' : (total && count) || '\u00a0'}</p>
        {!!hunt.got?.ignored.length && <p className="small faint mid-line">{hunt.got.ignored.join(' ')}</p>}
        <Found hunt={hunt} show={asked.show} prices={a.order === 'cheap' || a.order === 'dear'} onAsk={go} none={<Nothing a={asked} onAsk={go} />} />
      </>}

      {filters && <Filters a={a} hunt={hunt} onChange={(b, extras) => setA({ ...a, b, ...(extras === undefined ? {} : { extras }) })} onClose={() => setFilters(false)} />}
      {held && random && <LookSheet raw={random} onClose={() => setHeld(false)} onAsk={go} />}
    </main>
  );
}
