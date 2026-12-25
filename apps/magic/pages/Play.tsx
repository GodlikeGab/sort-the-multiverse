import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import * as db from '../../../shared/db';
import { Modal, useSheetClose } from '../../../shared/Modal';
import { ask, askText, say } from '../../../shared/say';
import { api, projectThumb, type Project } from '../api';
import { TableTop } from '../components/TableTop';
import { localToday } from '../news';
import { DiceSheet } from '../play/Dice';
import {
  GAMES, HUES, keepGame, keepPod, LIVES, newGame, openGame, pod, seating, seatName, standings, tallies,
  type Deck, type Game, type Played, type Pod,
} from '../play/game';
import { gameDay, gameTime, PlayedSheet, wonBy } from '../play/Played';

/**
 * The Play tab (December 2026): a game of Commander with the life of the whole pod on this phone,
 * a deck in progress tried on the table, the words on cards, and the games you have played.
 */

/** Where a player's own edge is, from the way the panel is turned: the seat is lit from there. */
const EDGE: Record<number, string> = { 0: '50% 100%', 180: '50% 0%', 90: '0% 50%', [-90]: '100% 50%' };

/** The table seen from above: a seat for each player, in its place, lit from where that player sits, and in the middle what the game starts with. */
function SeatMap({ seats, around, onSeat, children }: { seats: { name: string; hue: number; life?: number; out?: boolean; deck?: string }[]; around: boolean; onSeat?: (i: number) => void; children?: ReactNode }) {
  const { rows, turn } = seating(seats.length, around);
  return (
    <div className={`seat-map r${rows.length}`}>
      {rows.map((r, k) => (
        <div key={k}>
          {r.map((i) => {
            const s = seats[i];
            const inside = <>{s.life != null && <b className="figure">{s.life}</b>}<span>{s.name}</span>{s.deck && <small>{s.deck}</small>}</>;
            const style = { '--c': HUES[s.hue], '--at': EDGE[turn[i]] } as CSSProperties;
            return onSeat
              ? <button type="button" key={i} data-turn={turn[i]} style={style} onClick={() => onSeat(i)} aria-label={`${s.name}: change the name`}>{inside}</button>
              : <div key={i} className={s.out ? 'out' : ''} style={style}>{inside}</div>;
          })}
        </div>
      ))}
      {children}
    </div>
  );
}

function DeckChoice({ value, decks, onPick }: { value: Deck | null; decks: Project[]; onPick: (d: Deck | null) => void }) {
  const mine = value && (value.id == null || !decks.some((p) => p.id === value.id)) ? value : null;
  const other = async () => {
    const name = await askText('Which deck?', { label: 'Deck name', yes: 'Use it', value: mine?.name ?? '' });
    if (name != null) onPick(name ? { id: null, name } : null);
  };
  return (
    <div className="chips">
      {decks.map((p) => <button type="button" key={p.id} className={`chip ${value?.id === p.id ? 'on' : ''}`} aria-pressed={value?.id === p.id} onClick={() => onPick(value?.id === p.id ? null : { id: p.id, name: p.name })}>{p.name}</button>)}
      <button type="button" className={`chip ${mine ? 'on' : ''}`} onClick={() => void other()}>{mine ? mine.name : 'Another deck'}</button>
    </div>
  );
}

/** How it ended: a tap saves the game. */
function AddResult({ date, deck }: { date: string; deck: Deck | null }) {
  const close = useSheetClose();
  const save = (won: boolean | null) => {
    const g: Played = { id: db.uid(), date: date || localToday(), minutes: null, deck, won, players: [], winner: won ? 0 : null, line: [] };
    close();
    void db.put(GAMES, g).then(() => say('Game added', () => db.remove(GAMES, g.id)));
  };
  return (
    <div className="add-result">
      <button type="button" className="btn primary" onClick={() => save(true)}>I won</button>
      <button type="button" className="btn" onClick={() => save(false)}>I lost</button>
      <button type="button" className="btn" onClick={() => save(null)}>No winner</button>
    </div>
  );
}

/** A game played without the counter. */
function AddGame({ decks, first, onClose }: { decks: Project[]; first: Deck | null; onClose: () => void }) {
  const [date, setDate] = useState(localToday);
  const [deck, setDeck] = useState<Deck | null>(first);
  return (
    <Modal narrow onClose={onClose}>
      <div className="add-game">
        <h2>Add a game</h2>
        <div className="field"><label className="label" htmlFor="g-date">Played on</label><input id="g-date" type="date" className="input" value={date} max={localToday()} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="field"><span className="label">Your deck</span><DeckChoice value={deck} decks={decks} onPick={setDeck} /></div>
        <AddResult date={date} deck={deck} />
      </div>
    </Modal>
  );
}

function Record({ games, onOpen }: { games: Played[]; onOpen: (g: Played) => void }) {
  const [all, setAll] = useState(false);
  const list = [...games].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const won = list.filter((g) => g.won).length;
  const timed = list.flatMap((g) => (g.minutes ? [g.minutes] : []));
  const mean = timed.length ? Math.round(timed.reduce((a, b) => a + b, 0) / timed.length) : null;
  const decks = tallies(list);
  const shown = all ? list : list.slice(0, 5);
  return (
    <>
      <div className="stat-tiles">
        <div className="stat-tile"><span className="big">{list.length}</span><span className="cap">{list.length === 1 ? 'game' : 'games'}</span></div>
        <div className="stat-tile"><span className="big">{won}</span><span className="cap">won</span></div>
        {mean != null && <div className="stat-tile"><span className="big">{mean}</span><span className="cap">{mean === 1 ? 'minute' : 'minutes'} a game</span></div>}
      </div>
      {decks.length > 0 && <ul className="deck-tally">
        {decks.map((d) => <li key={d.id ?? d.deck}><strong>{d.deck}</strong><span className="small muted">{d.won} of {d.games} won</span><i aria-hidden>{Array.from({ length: Math.min(20, d.games) }, (_, k) => <u key={k} className={k < Math.round((d.won / d.games) * Math.min(20, d.games)) ? 'on' : ''} />)}</i></li>)}
      </ul>}
      <div className="rows">
        {shown.map((g) => (
          <button type="button" key={g.id} className="deck-row" onClick={() => onOpen(g)}>
            <span className={`game-mark ${g.won ? 'won' : ''}`}><i className="ink" data-ico={g.won ? 'crown' : 'swords'} aria-hidden /></span>
            <span><strong>{wonBy(g)}</strong><span className="small muted">{[gameDay(g.date), g.deck?.name, gameTime(g.minutes)].filter(Boolean).join(', ')}</span></span>
            <i className="go" aria-hidden />
          </button>
        ))}
      </div>
      {list.length > 5 && !all && <button type="button" className="btn ghost wide-btn" onClick={() => setAll(true)}>All {list.length} games</button>}
    </>
  );
}

export default function Play() {
  const nav = useNavigate();
  const [set, setSet] = useState<Pod>(pod);
  const [open, setOpen] = useState<Game | null>(openGame);
  const [projects, setProjects] = useState<Project[]>([]);
  const games = db.useCollection<Played>(GAMES);
  const [params, setParams] = useSearchParams();
  const [sheet, setSheet] = useState<'add' | 'dice' | 'table' | null>(params.has('dice') ? 'dice' : null);
  const seen = params.get('game');
  const played = games?.find((g) => g.id === seen) ?? null;
  useEffect(() => { api.projects().then(setProjects).catch(() => {}); }, []);
  const change = (p: Partial<Pod>) => { const next = { ...set, ...p }; setSet(next); keepPod(next); };
  const decks = projects.filter((p) => p.state && p.state.keep > 0);
  const ready = decks.filter((p) => p.state!.keep >= 20 && p.state!.keep <= 99);
  // A deck renamed since, or deleted, is taken as it is now.
  const deck = set.deck?.id != null ? decks.filter((p) => p.id === set.deck!.id).map((p) => ({ id: p.id, name: p.name }))[0] ?? (projects.length ? null : set.deck) : set.deck;

  const start = () => { keepGame(newGame({ ...set, deck })); nav('/magic/play/game'); };
  const rename = async (i: number) => {
    const name = await askText(i ? `Who is player ${i + 1}?` : 'Your name', { label: 'Name', value: set.names[i] ?? '' });
    if (name == null) return;
    const names = Array.from({ length: 6 }, (_, k) => set.names[k] ?? '');
    names[i] = name.slice(0, 18);
    change({ names });
  };
  const drop = async () => {
    if (!await ask('Drop this game?', { yes: 'Drop it', body: 'Its life totals are forgotten and it does not count in your record.', danger: true })) return;
    keepGame(null); setOpen(null);
  };
  const clear = (k: string) => { params.delete(k); setParams(params, { replace: true }); };
  const st = open ? standings(open) : null;

  return (
    <main className="page play-page">
      <h1 className="sr-only">Play</h1>
      <section className="table-lead no-ico">
        {open && st ? <>
          <SeatMap seats={open.seats.map((s, i) => ({ ...s, life: st[i].life, out: !!st[i].out }))} around={open.around} />
          <button type="button" className="btn primary wide-btn" onClick={() => nav('/magic/play/game')}>Back to the game</button>
          <button type="button" className="btn ghost sm" onClick={() => void drop()}>Drop this game</button>
        </> : <>
          <SeatMap seats={Array.from({ length: set.n }, (_, i) => ({ name: seatName(set, i), hue: i, deck: i ? undefined : deck?.name }))} around={set.around} onSeat={(i) => void rename(i)}>
            <button type="button" className="seat-hub" aria-label={`${set.life} life each. Change how the game starts`} onClick={() => setSheet('table')}><TableTop flat /><b className="figure">{set.life}</b><small>life</small></button>
          </SeatMap>
          <div className="seg" role="group" aria-label="Players">{[2, 3, 4, 5, 6].map((n) => <button type="button" key={n} className={set.n === n ? 'on' : ''} aria-pressed={set.n === n} aria-label={`${n} players`} onClick={() => change({ n })}>{n}</button>)}</div>
          <button type="button" className="btn primary wide-btn" onClick={start}>Start a game</button>
        </>}
      </section>

      <div className="quick-tiles acts">
        <button type="button" className="quick-tile" onClick={() => setSheet('dice')}><i className="ink" data-ico="dice" aria-hidden />Dice</button>
        <Link className="quick-tile" to="/magic/words"><i className="ink" data-ico="book" aria-hidden />Card words</Link>
        <button type="button" className="quick-tile" onClick={() => setSheet('add')}><i className="ink" data-ico="plus" aria-hidden />Add a game</button>
      </div>

      {ready.length > 0 && <>
        <h2 className="sec-head">Try your deck</h2>
        <div className="rows">
          {ready.map((p) => (
            <Link key={p.id} className="deck-row" to={`/magic/projects/${p.id}/table`}>
              {projectThumb(p) ? <img src={projectThumb(p)!} alt="" loading="lazy" /> : <span className="thumb-empty" />}
              <span><strong>{p.name}</strong><span className="small muted">{p.state!.keep} kept cards{p.state!.keep < 99 ? `, ${99 - p.state!.keep} basics` : ''}</span></span>
              <i className="go" aria-hidden />
            </Link>
          ))}
        </div>
      </>}

      <h2 className="sec-head">Your games</h2>
      {games && (games.length > 0 ? <Record games={games} onOpen={(g) => { params.set('game', g.id); setParams(params, { replace: true }); }} /> : <p className="muted mid-line none">Finished games and your record go here</p>)}

      {sheet === 'add' && <AddGame decks={decks} first={deck} onClose={() => setSheet(null)} />}
      {sheet === 'table' && (
        <Modal narrow onClose={() => setSheet(null)}>
          <div className="table-set">
            <h2>The table</h2>
            <div className="field"><span className="label">Starting life</span><div className="seg">{LIVES.map((n) => <button type="button" key={n} className={set.life === n ? 'on' : ''} aria-pressed={set.life === n} onClick={() => change({ life: n })}>{n}</button>)}</div></div>
            {set.n > 2 && <div className="field"><span className="label">Players sit</span><div className="seg"><button type="button" className={set.around ? 'on' : ''} aria-pressed={set.around} onClick={() => change({ around: true })}>Along the sides</button><button type="button" className={set.around ? '' : 'on'} aria-pressed={!set.around} onClick={() => change({ around: false })}>At both ends</button></div></div>}
            <div className="field"><span className="label">Your deck</span><DeckChoice value={deck} decks={decks} onPick={(d) => change({ deck: d })} /></div>
          </div>
        </Modal>
      )}
      {sheet === 'dice' && <DiceSheet onClose={() => { setSheet(null); if (params.has('dice')) clear('dice'); }} />}
      {played && <PlayedSheet key={played.id} g={played} onClose={() => clear('game')} />}
    </main>
  );
}
