import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { lsKey } from '../../../shared/app';
import { useAwake } from '../../../shared/awake';
import { Gone } from '../../../shared/bits';
import { tick } from '../../../shared/boot';
import { Modal } from '../../../shared/Modal';
import { bare } from '../../../shared/Quick';
import { ask, askText, say } from '../../../shared/say';
import { play } from '../../../shared/sound';
import { api, type Card } from '../api';
import { CardDetails, CardFoot } from '../components/CardModal';
import { TableTop } from '../components/TableTop';
import { OracleText } from '../components/Mana';
import { moveCard } from '../components/Shared';
import { DiceSheet } from './Dice';
import {
  basicName, cardsOn, change, deal, draw, find, isLand, isSpell, keepSolo, move, nextTurn, openSolo, owed, shuffle, token, where, ZONE_NAMES,
  type Piece, type Solo, type Zone,
} from './solitaire';

/**
 * The deck on the table (December 2026): flick a card up out of the hand to play it, tap one on the
 * table to tap it, hold any card to read it and move it anywhere.
 */
type Deck = { by: Map<string, Card>; ids: string[]; commander: string | null; art: Map<string, string>; basic: string; name: string };
/** A card, a pile, or a card over the pile it lies in. */
type Open = { k?: number; zone?: Zone } | 'menu' | 'dice' | 'token' | null;

/** What a card looks like here: its picture (the printing you picked, if you did), or its name on a plain card. */
function Look({ p, deck }: { p: Piece; deck: Deck }) {
  const c = deck.by.get(p.c);
  const src = c && (p.over ? c.backImages?.normal : deck.art.get(c.id) ?? c.images.normal);
  if (src) return <img src={src} alt="" draggable={false} />;
  return <span className={`plain-card ${p.token ? 'token' : c ? '' : 'basic'}`} data-land={p.token || c ? undefined : deck.basic}>{p.token ?? c?.name ?? deck.basic}</span>;
}
const nameOf = (p: Piece, deck: Deck) => p.token ?? deck.by.get(p.c)?.name ?? deck.basic;

/** A card on the battlefield: a tap taps it, holding it opens it. */
function Laid({ p, deck, onTap, onHold }: { p: Piece; deck: Deck; onTap: () => void; onHold: () => void }) {
  const t = useRef({ timer: 0, x: 0, y: 0, held: false });
  useEffect(() => { const x = t.current; return () => window.clearTimeout(x.timer); }, []);
  const stop = () => window.clearTimeout(t.current.timer);
  return (
    <button type="button" className={`laid ${p.tapped ? 'tapped' : ''}`} aria-label={`${nameOf(p, deck)}${p.tapped ? ', tapped' : ''}`}
      onPointerDown={(e) => { t.current = { x: e.clientX, y: e.clientY, held: false, timer: window.setTimeout(() => { t.current.held = true; tick(); onHold(); }, 420) }; }}
      onPointerMove={(e) => { if (Math.hypot(e.clientX - t.current.x, e.clientY - t.current.y) > 10) stop(); }}
      onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop}
      onClick={() => { if (!t.current.held) onTap(); }}>
      <Look p={p} deck={deck} />
      {!!p.n && <b className="laid-n">{p.n > 0 ? '+' : '−'}{Math.abs(p.n)}</b>}
    </button>
  );
}

/** The hand, fanned so that every card fits. A card follows the finger; let go high enough and it is played. */
function Hand({ list, deck, onPlay, onOpen }: { list: Piece[]; deck: Deck; onPlay: (p: Piece) => void; onOpen: (p: Piece) => void }) {
  const drag = useRef<{ k: number; x: number; y: number; far: boolean } | null>(null);
  const moved = useRef(false); // the touch just ended was a drag, not a tap
  const mid = (list.length - 1) / 2;
  const at = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return null;
    return { dx: e.clientX - d.x, dy: Math.min(0, e.clientY - d.y) + Math.max(0, e.clientY - d.y) * 0.2 };
  };
  const drop = (e: PointerEvent<HTMLButtonElement>, counts: boolean, p: Piece) => {
    const m = at(e), d = drag.current;
    drag.current = null;
    const el = e.currentTarget;
    el.removeAttribute('data-drag'); el.removeAttribute('data-ready');
    el.style.removeProperty('--dx'); el.style.removeProperty('--dy');
    if (counts && m && d?.far && m.dy < -58) onPlay(p);
  };
  return (
    <div className="solo-hand" style={{ '--n': Math.max(1, list.length) } as CSSProperties}>
      {list.map((p, i) => (
        <button type="button" key={p.k} className="in-hand" aria-label={`${nameOf(p, deck)}, in hand`} style={{ '--i': i, '--off': i - mid } as CSSProperties}
          onPointerDown={(e) => { if (e.button) return; drag.current = { k: p.k, x: e.clientX, y: e.clientY, far: false }; moved.current = false; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => {
            const m = at(e);
            if (!m || drag.current?.k !== p.k) return;
            if (!drag.current.far && Math.hypot(m.dx, m.dy) < 8) return;
            drag.current.far = moved.current = true;
            const el = e.currentTarget, was = el.hasAttribute('data-ready');
            el.setAttribute('data-drag', '');
            el.style.setProperty('--dx', `${m.dx}px`); el.style.setProperty('--dy', `${m.dy}px`);
            if (m.dy < -58 !== was) { el.toggleAttribute('data-ready', m.dy < -58); if (m.dy < -58) tick(); }
          }}
          onPointerUp={(e) => drop(e, true, p)}
          onPointerCancel={(e) => drop(e, false, p)}
          onClick={(e) => { if (!e.detail || !moved.current) onOpen(p); }}>
          <Look p={p} deck={deck} />
        </button>
      ))}
    </div>
  );
}

/** One card, large, with everywhere it can go from here. */
function PieceSheet({ p, zone, tax, due, pid, deck, act, onClose }: { p: Piece; zone: Zone; tax: number; /** Cards still owed to the bottom after a mulligan. */ due: number; pid: string; deck: Deck; act: (f: (s: Solo) => Solo, said?: string) => void; onClose: () => void }) {
  const c = deck.by.get(p.c);
  const name = nameOf(p, deck);
  const [over, setOver] = useState(!!p.over);
  const go = (to: Zone, o?: Parameters<typeof move>[3]) => { onClose(); act((s) => move(s, p.k, to, o)); };
  // The deck in the app, not the game: the card stays on the table until the next one.
  const cut = () => { if (c) void moveCard(pid, c, 'cut', () => {}).catch(() => say('That card isn’t in this round any more')); };
  const back = !!c?.backImages;
  const spell = isSpell(c, over);
  const main: [string, () => void] =
    due > 0 && zone === 'hand' ? ['Put on the bottom', () => go('library', { bottom: true })] :
    zone === 'field' ? [p.tapped ? 'Untap' : 'Tap', () => { onClose(); act((s) => change(s, p.k, (x) => ({ ...x, tapped: !x.tapped }))); }]
    : zone === 'library' ? ['Put into your hand', () => go('hand')]
    : spell && zone === 'hand' ? ['Cast it', () => go('grave')]
    : [zone === 'hand' ? 'Play it' : zone === 'command' ? (tax ? `Cast it for {${tax}} more` : 'Cast it') : 'Onto the battlefield', () => go('field', { over })];
  const more: [string, string, () => void][] = due > 0 && zone === 'hand' ? [] : ([
    zone !== 'field' && zone !== 'command' && !(zone === 'hand' && !spell) && ['Battlefield', 'table', () => go('field', { over })],
    zone === 'library' && ['In tapped', 'refresh', () => go('field', { over, tapped: true })],
    zone !== 'hand' && zone !== 'library' && !p.token && ['Hand', 'hand', () => go('hand')],
    zone !== 'grave' && !(spell && zone === 'hand') && zone !== 'command' && [p.token ? 'Remove' : zone === 'hand' ? 'Discard' : 'Graveyard', p.token ? 'trash' : 'inbox', () => go('grave')],
    zone !== 'exile' && zone !== 'command' && !p.token && ['Exile', 'ban', () => go('exile')],
    !p.token && zone !== 'command' && ['Top of library', 'upload', () => go('library')],
    !p.token && zone !== 'command' && ['Bottom', 'download', () => go('library', { bottom: true })],
    p.c === deck.commander && !!deck.commander && zone !== 'command' && ['Command zone', 'crown', () => go('command')],
  ] as ([string, string, () => void] | false)[]).filter((x): x is [string, string, () => void] => !!x);
  const src = c && (over ? c.backImages?.large ?? c.backImages?.normal : deck.art.get(c.id) ?? c.images.large ?? c.images.normal);
  return (
    <Modal onClose={onClose}>
      <div className="solo-card card-sheet">
        <h2 className="sr-only">{name}</h2>
        <div className={`solo-pic ${src ? '' : 'small-pic'}`}>{src ? <img src={src} alt={name} /> : <Look p={{ ...p, over }} deck={deck} />}</div>
        {back && zone !== 'field' && <button type="button" className="btn sm no-ico" onClick={() => setOver(!over)}><i className="ink" data-ico="refresh" aria-hidden />Turn over</button>}
        <button type="button" className="btn primary wide-btn" onClick={main[1]}><OracleText text={main[0]} /></button>
        {zone === 'field' && (
          <div className="solo-count"><button type="button" className="btn" aria-label="One counter less" onClick={() => act((s) => change(s, p.k, (x) => ({ ...x, n: (x.n ?? 0) - 1 })))}>−</button>
            <span><b>{p.n ? (p.n > 0 ? `+${p.n}` : `−${-p.n}`) : 0}</b><small>counters</small></span>
            <button type="button" className="btn" aria-label="One counter more" onClick={() => act((s) => change(s, p.k, (x) => ({ ...x, n: (x.n ?? 0) + 1 })))}>+</button></div>
        )}
        {(more.length > 0 || back) && <div className="quick-tiles solo-goes">
          {more.map(([t, ico, f]) => <button type="button" className="quick-tile" key={t} onClick={f}><i className="ink" data-ico={ico} />{t}</button>)}
          {back && zone === 'field' && <button type="button" className="quick-tile" onClick={() => { onClose(); act((s) => change(s, p.k, (x) => ({ ...x, over: !x.over }))); }}><i className="ink" data-ico="swap" />Turn over</button>}
        </div>}
        {c && <><CardDetails card={c} />
          <CardFoot card={c} pid={pid} />
          {c.id !== deck.commander && deck.ids.includes(c.id) && <button type="button" className="btn ghost danger" onClick={cut}>Cut it from the deck</button>}
        </>}
      </div>
    </Modal>
  );
}

/** A pile looked through: the graveyard and exile as they lie, the library by name or from the top. */
function PileSheet({ zone, s, deck, act, onOpen, onClose }: { zone: Zone; s: Solo; deck: Deck; act: (f: (s: Solo) => Solo, said?: string) => void; onOpen: (p: Piece) => void; onClose: () => void }) {
  const [top, setTop] = useState(0); // how many cards of the library you are looking at
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');
  const list = s.zones[zone];
  const lib = zone === 'library';
  const shown = !lib ? [...list].reverse()
    : searching ? [...list].filter((p) => bare(`${nameOf(p, deck)} ${deck.by.get(p.c)?.typeLine ?? 'Basic Land'}`).includes(bare(q.trim()))).sort((a, b) => nameOf(a, deck).localeCompare(nameOf(b, deck)))
    : list.slice(0, top);
  // The same basic over and over says nothing: one of them, with how many there are.
  const basics = searching ? shown.filter((p) => !p.c).length : 0;
  const wall = searching ? shown.filter((p, i) => p.c || shown.findIndex((x) => !x.c) === i) : shown;
  const leave = () => { if (searching) act(shuffle, 'Library shuffled'); onClose(); };
  return (
    <Modal onClose={leave}>
      <div className={`solo-pile ${searching ? 'searching' : ''}`}>
        <h2>{ZONE_NAMES[zone]}</h2>
        <p className="small muted mid-line">{list.length} card{list.length === 1 ? '' : 's'}</p>
        {lib && !searching && !top && (
          <div className="quick-tiles">
            <button type="button" className="quick-tile" onClick={() => { onClose(); act(draw); }}><i className="ink" data-ico="hand" />Draw</button>
            <button type="button" className="quick-tile" onClick={() => setTop(1)}><i className="ink" data-ico="eye" />Look at the top</button>
            <button type="button" className="quick-tile" onClick={() => setSearching(true)}><i className="ink" data-ico="search" />Search it</button>
            <button type="button" className="quick-tile" onClick={() => { onClose(); act(shuffle, 'Library shuffled'); }}><i className="ink" data-ico="shuffle" />Shuffle</button>
            <button type="button" className="quick-tile" disabled={!list.length} onClick={() => act((x) => (x.zones.library[0] ? move(x, x.zones.library[0].k, 'grave') : x))}><i className="ink" data-ico="inbox" />Mill one</button>
            <button type="button" className="quick-tile" disabled={!list.length} onClick={() => { onClose(); act((x) => (x.zones.library[0] ? move(x, x.zones.library[0].k, 'exile') : x)); }}><i className="ink" data-ico="ban" />Exile the top</button>
          </div>
        )}
        {searching && <label className="quick-find"><i className="ink" data-ico="search" /><input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="A name, or a type" aria-label="Find a card" /></label>}
        {searching && !wall.length && <p className="muted mid-line none">No “{q.trim()}” left in the library</p>}
        {!lib && !list.length && <p className="muted mid-line none">Nothing here yet</p>}
        {wall.length > 0 && <div className="solo-wall">
          {wall.map((p) => <button type="button" key={p.k} className="wall-card" aria-label={nameOf(p, deck)} onClick={() => onOpen(p)}><Look p={p} deck={deck} />{!p.c && !p.token && basics > 1 && <b className="laid-n">{basics}</b>}</button>)}
        </div>}
        {lib && top > 0 && <div className="row pair">
          <button type="button" className="btn" disabled={top >= list.length} onClick={() => setTop(top + 1)}>One more</button>
          <button type="button" className="btn primary" onClick={onClose}>Done</button>
        </div>}
      </div>
    </Modal>
  );
}

const TOKENS = ['Treasure', 'Food', 'Clue', 'Creature 1/1', 'Creature 3/3'];

export function Table() {
  const { id } = useParams();
  const nav = useNavigate();
  const [deck, setDeck] = useState<Deck | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [s, setS] = useState<Solo | null>(null);
  const past = useRef<Solo[]>([]);
  const [open, setOpen] = useState<Open>(null);
  useAwake(!!s);

  const load = useCallback(() => {
    setFailed(null);
    Promise.all([api.project(id!), api.deckCards(id!)]).then(async ([p, d]) => {
      const by = new Map(d.cards.map((c) => [c.id, c]));
      const ids = d.cards.filter((c) => c.id !== d.commanderId).map((c) => c.id);
      if (ids.length < 20 || ids.length > 99) { setFailed(ids.length > 99 ? 'A deck has 99 cards beside its commander. Cut a few more first.' : 'Keep at least 20 cards to put this deck on the table.'); return; }
      if (p.commander && !by.has(p.commander.id)) by.set(p.commander.id, p.commander);
      const art = new Map<string, string>();
      for (const [cid, pick] of Object.entries(d.picks ?? {})) if (pick?.image) art.set(cid, pick.image);
      const made: Deck = { by, ids, commander: p.commander?.id ?? null, art, basic: basicName(p.commander?.colorIdentity ?? []), name: p.name };
      const was = openSolo(id!);
      const on = was && cardsOn(was);
      const same = !!on && on.size === ids.length + (made.commander ? 1 : 0) && ids.every((c) => on.has(c));
      // A table left open goes on as it was, with the cards it was dealt; one not begun follows the deck.
      const missing = was && was.turn > 0 && !same ? [...on!].filter((c) => !by.has(c)) : [];
      if (missing.length) for (const c of await api.cardsById(missing)) by.set(c.id, c);
      const goes = was && (same || was.turn > 0) && [...on!].every((c) => by.has(c));
      const fresh = () => { past.current = []; setS(deal(ids, made.commander)); };
      setDeck(made);
      if (goes) setS(was); else fresh();
      if (goes && !same) say('Your deck has changed since this game began.', fresh, { label: 'Start over' });
      if (!localStorage.getItem(lsKey('soloSeen'))) { localStorage.setItem(lsKey('soloSeen'), '1'); say('Hold any card to read it or move it', undefined, { ms: 6500 }); }
    }).catch((e) => setFailed((e as Error).message));
  }, [id]);
  useEffect(load, [load]);
  useEffect(() => { if (s) keepSolo(id!, s); }, [id, s]);

  const act = useCallback((f: (s: Solo) => Solo, said?: string) => {
    setS((was) => { if (!was) return was; const now = f(was); if (now !== was) { past.current.push(was); if (past.current.length > 120) past.current.shift(); } return now; });
    if (said) say(said);
  }, []);
  const undo = () => { const was = past.current.pop(); if (was) { setS(was); play('toggle'); } };
  const lands = useMemo(() => (s && deck ? s.zones.field.filter((p) => isLand(deck.by.get(p.c), p)) : []), [s, deck]);
  const inHand = s && deck ? s.zones.hand.filter((p) => isLand(deck.by.get(p.c), p)).length : 0;

  if (failed) return <Gone to={`/magic/projects/${id}`} back="Project">{failed}</Gone>;
  if (!s || !deck) return <main className="page"><div className="spinner" /></main>;

  const others = s.zones.field.filter((p) => !lands.includes(p));
  const put = (p: Piece) => { const spell = isSpell(deck.by.get(p.c)); play(spell ? 'toggle' : 'tap'); act((x) => move(x, p.k, spell ? 'grave' : 'field')); };
  const tapIt = (p: Piece) => { tick(); play('tap'); act((x) => change(x, p.k, (y) => ({ ...y, tapped: !y.tapped }))); };
  const again = async () => {
    setOpen(null);
    if (s.turn > 0 && !await ask('Start over?', { yes: 'Deal a new hand', body: 'The table is cleared and the deck is shuffled.' })) return;
    past.current = []; setS(deal(deck.ids, deck.commander)); play('toggle');
  };
  const on = open && typeof open === 'object' ? open : {};
  const card = on.k != null ? find(s, on.k) : null;
  const cardZone = card ? where(s, card.k) : null;
  const row = (list: Piece[], cls: string) => list.length > 0 && (
    <div className={cls}>{list.map((p) => <Laid key={p.k} p={p} deck={deck} onTap={() => tapIt(p)} onHold={() => setOpen({ k: p.k })} />)}</div>
  );
  const due = owed(s);

  return (
    <main className="full-page solo-page" onContextMenu={(e) => e.preventDefault()}>
      {/* The table itself: a mark is lit for each card left in the library. */}
      <div className="on-table solo-table" aria-hidden><TableTop lit={s.zones.library.length} /></div>
      <header className="solo-top">
        <button type="button" className="round" aria-label="Leave the table" onClick={() => nav(-1)}><i className="back-arrow" aria-hidden /></button>
        <span><h1>{s.turn ? `Turn ${s.turn}` : 'Opening hand'}</h1><small>{deck.name}</small></span>
        <button type="button" className="round" aria-label="Tokens, dice and starting over" onClick={() => setOpen('menu')}><i className="ink" data-ico="list" /></button>
      </header>

      <section className="solo-field" aria-label="Battlefield">
        {!s.zones.field.length && (s.turn ? <p className="muted">Flick a card up to play it</p>
          : <div className="solo-open"><b className="figure">{inHand}</b><span>land{inHand === 1 ? '' : 's'} in hand</span>
            <small className="muted">{due ? `Tap ${due === 1 ? 'a card' : `${due} cards`} to put on the bottom` : `${deck.ids.length} kept cards${deck.ids.length < 99 ? `, ${99 - deck.ids.length} basics` : ''}`}</small></div>)}
        {row(others, 'solo-row')}
        {row(lands, 'solo-row lands')}
      </section>

      <div className="solo-piles">
        {(['library', 'grave', 'exile', 'command'] as Zone[]).filter((z) => z !== 'command' || deck.commander).map((z) => {
          const list = s.zones[z];
          const face = z === 'command' ? list[0] : list[list.length - 1];
          return (
            <button type="button" key={z} className="solo-pile-btn" aria-label={`${ZONE_NAMES[z]}: ${list.length}`} disabled={z === 'command' && !list.length}
              onClick={() => setOpen(z === 'command' ? { k: list[0].k } : { zone: z })}>
              <span className={`pile-face ${z}`}>{z === 'library' ? (list.length > 0 && <i className="card-back" />) : face && <Look p={face} deck={deck} />}</span>
              <span className="pile-name">{z === 'command' ? (s.tax ? `+${s.tax} tax` : 'Command') : ZONE_NAMES[z]}{z !== 'command' && <b>{list.length}</b>}</span>
            </button>
          );
        })}
      </div>

      <Hand list={s.zones.hand} deck={deck} onPlay={put} onOpen={(p) => setOpen({ k: p.k })} />

      <footer className="solo-foot no-ico">
        {s.turn === 0 ? <>
          <button type="button" className="btn" onClick={() => { play('toggle'); setS(deal(deck.ids, deck.commander, s.mulligans + 1)); past.current = []; }}>Mulligan</button>
          <button type="button" className="btn primary" onClick={() => { play('go'); act(nextTurn); }}>Keep</button>
        </> : <>
          <button type="button" className="btn" disabled={!past.current.length} onClick={undo}>Undo</button>
          <button type="button" className="btn primary" onClick={() => { play('go'); act(nextTurn); }}>Next turn</button>
        </>}
      </footer>

      {on.zone && <PileSheet zone={on.zone} s={s} deck={deck} act={act} onOpen={(p) => setOpen({ zone: on.zone, k: p.k })} onClose={() => setOpen(null)} />}
      {card && cardZone && <PieceSheet key={card.k} p={card} zone={cardZone} tax={s.tax} due={due} pid={id!} deck={deck} act={act} onClose={() => setOpen(on.zone ? { zone: on.zone } : null)} />}
      {open === 'menu' && (
        <Modal narrow onClose={() => setOpen(null)}>
          <div className="table-menu">
            <h2>{deck.name}</h2>
            <div className="quick-tiles">
              <button type="button" className="quick-tile" onClick={() => setOpen('token')}><i className="ink" data-ico="sparkle" />Make a token</button>
              <button type="button" className="quick-tile" onClick={() => setOpen('dice')}><i className="ink" data-ico="dice" />Dice</button>
              <button type="button" className="quick-tile" onClick={() => void again()}><i className="ink" data-ico="shuffle" />Start over</button>
            </div>
          </div>
        </Modal>
      )}
      {open === 'token' && (
        <Modal narrow onClose={() => setOpen(null)}>
          <div className="table-menu">
            <h2>Make a token</h2>
            <div className="token-tiles no-ico">
              {TOKENS.map((t) => <button type="button" key={t} className="btn" onClick={() => { play('toggle'); act((x) => token(x, t)); setOpen(null); }}>{t}</button>)}
              <button type="button" className="btn" onClick={() => { setOpen(null); void askText('Which token?', { label: 'Token', yes: 'Make it' }).then((t) => { if (t) act((x) => token(x, t)); }); }}>Another</button>
            </div>
          </div>
        </Modal>
      )}
      {open === 'dice' && <DiceSheet onClose={() => setOpen(null)} />}
    </main>
  );
}
