import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAwake } from '../../../shared/awake';
import { tick } from '../../../shared/boot';
import { burst } from '../../../shared/burst';
import * as db from '../../../shared/db';
import { Modal } from '../../../shared/Modal';
import { ask } from '../../../shared/say';
import { play, unlockAudio } from '../../../shared/sound';
import { localToday } from '../news';
import { DiceSheet } from './Dice';
import {
  finish, GAMES, happen, holder, HUES, keepGame, lastStanding, LETHAL, openGame, OUT_SAYS, roll, seating, seconds, standings, undo,
  type Game, type Kind, type Standing,
} from './game';

/**
 * The table (December 2026): one lit panel per player, each turned toward the side its player sits
 * on. A tap on the left or right half of a panel is one life, holding runs in tens; the swords under
 * the number open that player's damage by commander, poison and tax. The button in the middle holds
 * what concerns everyone. Nothing here scrolls, and several fingers can tap at once.
 */

/** Half a counter: a tap is one, holding it runs in `run`s. Every finger is followed by itself. */
function Half({ sign, run, label, onStep }: { sign: 1 | -1; run: number; label: string; onStep: (d: number) => void }) {
  const fingers = useRef(new Map<number, { timer: number; ran: boolean }>());
  const latest = useRef(onStep);
  useEffect(() => { latest.current = onStep; });
  useEffect(() => { const f = fingers.current; return () => f.forEach((x) => window.clearTimeout(x.timer)); }, []);
  const step = (d: number) => { latest.current(d); tick(); play('tap'); };
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button) return;
    unlockAudio();
    const f = { timer: 0, ran: false };
    const again = () => { f.ran = true; step(sign * run); f.timer = window.setTimeout(again, 620); };
    f.timer = window.setTimeout(again, 460);
    fingers.current.set(e.pointerId, f);
    e.currentTarget.toggleAttribute('data-on', true);
  };
  const up = (e: PointerEvent<HTMLButtonElement>, counts: boolean) => {
    const f = fingers.current.get(e.pointerId);
    if (!f) return;
    window.clearTimeout(f.timer);
    fingers.current.delete(e.pointerId);
    if (!fingers.current.size) e.currentTarget.toggleAttribute('data-on', false);
    if (counts && !f.ran) step(sign);
  };
  return (
    <button type="button" className={`half ${sign > 0 ? 'more' : 'less'}`} aria-label={label}
      onPointerDown={down} onPointerUp={(e) => up(e, true)} onPointerCancel={(e) => up(e, false)}
      onClick={(e) => { if (!e.detail) step(sign); }}>
      <i aria-hidden>{sign > 0 ? '+' : '−'}</i>
    </button>
  );
}

/** One thing counted on the back of a panel: plus above the number, minus below it. */
function Pillar({ ico, hue, name, n, full, onStep }: { ico?: string; hue?: number; name: string; n: number; full?: number; onStep: (d: number) => void }) {
  return (
    <div className={`pillar ${full && n >= full ? 'full' : ''} ${n ? '' : 'zero'}`} style={hue == null ? undefined : { '--c': HUES[hue] } as CSSProperties}>
      <Half sign={1} run={5} label={`${name}: one more`} onStep={onStep} />
      <span className="pillar-n">{ico && <i className="ink" data-ico={ico} />}<b>{n}</b><small>{name}</small></span>
      <Half sign={-1} run={5} label={`${name}: one less`} onStep={onStep} />
    </div>
  );
}

type Act = (s: number, k: Kind, d: number, by?: number) => void;

function Panel({ g, i, st, turn, lit, back, onBack, act }: {
  g: Game; i: number; st: Standing; turn: number; lit: boolean; back: boolean; onBack: (on: boolean) => void; act: Act;
}) {
  const me = g.seats[i];
  const crown = holder(g, 'monarch') === i;
  const began = holder(g, 'first') === i;
  // The run of taps under way, shown beside the number; its time is its key, so each tap starts its fade again.
  const now = seconds(g);
  const run = [...g.log].reverse().find((h) => (h.k === 'life' || h.k === 'dmg') && h.s === i);
  const delta = run && now - run.t < 2.5 ? (run.k === 'dmg' ? -run.d : run.d) : 0;
  const hurt = st.dmg.flatMap((d, by) => (d ? [{ d, by }] : []));
  return (
    <section className={`seat ${st.out ? 'out' : ''} ${lit ? 'lit' : ''} ${st.life <= 10 && !st.out ? 'low' : ''}`} style={{ '--c': HUES[me.hue], '--turn': `${turn}deg` } as CSSProperties} data-side={turn % 180 ? '' : undefined} aria-label={`${me.name}: ${st.life} life`}>
      <div className="seat-in">
        {back ? (
          <div className="seat-back">
            <div className="seat-top">
              <button type="button" className={`seat-chip ${crown ? 'on' : ''}`} aria-pressed={crown} aria-label="Monarch" onClick={() => act(i, 'monarch', crown ? 0 : 1)}><i className="ink" data-ico="crown" /><span>Monarch</span></button>
              <button type="button" className={`seat-chip ${st.out === 'left' ? 'on' : ''}`} aria-pressed={st.out === 'left'} onClick={() => act(i, 'left', st.out === 'left' ? -1 : 1)}>{st.out === 'left' ? 'Back in' : 'Left'}</button>
              <button type="button" className="seat-chip done" onClick={() => onBack(false)}>Done</button>
            </div>
            <div className="pillars">
              {g.seats.map((o, by) => (by === i ? null : <Pillar key={by} hue={o.hue} name={o.name} n={st.dmg[by]} full={LETHAL.commander} onStep={(d) => act(i, 'dmg', d, by)} />))}
              <Pillar ico="drop" name="Poison" n={st.poison} full={LETHAL.poison} onStep={(d) => act(i, 'poison', d)} />
              <Pillar ico="cards" name="Tax" n={st.tax} onStep={(d) => act(i, 'tax', d * 2)} />
            </div>
          </div>
        ) : (
          <>
            <Half sign={-1} run={10} label={`${me.name}: lose life`} onStep={(d) => act(i, 'life', d)} />
            <Half sign={1} run={10} label={`${me.name}: gain life`} onStep={(d) => act(i, 'life', d)} />
            <span className="seat-name">{crown && <i className="ink" data-ico="crown" />}{me.name}{began && <em>first</em>}</span>
            <span className="seat-life" key={`life${st.life}`}>{String(st.life).replace('-', '−')}</span>
            {delta !== 0 && <span className={`seat-delta ${delta > 0 ? 'up' : 'down'}`} key={`run${run!.t}`}>{delta > 0 ? '+' : '−'}{Math.abs(delta)}</span>}
            <button type="button" className="seat-marks" aria-label={`${me.name}: commander damage, poison and tax`} onClick={() => onBack(true)}>
              {st.out ? <em>{OUT_SAYS[st.out]}</em> : <>
              {hurt.map(({ d, by }) => <span key={by} style={{ '--c': HUES[g.seats[by].hue] } as CSSProperties}>{d}</span>)}
              {st.poison > 0 && <span className="plain"><i className="ink" data-ico="drop" />{st.poison}</span>}
              {st.tax > 0 && <span className="plain"><i className="ink" data-ico="cards" />+{st.tax}</span>}
              {!hurt.length && !st.poison && !st.tax && <i className="ink" data-ico="swords" />}</>}
            </button>
          </>
        )}
      </div>
    </section>
  );
}

const clock = (s: number) => { const m = Math.floor(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };

export function Counter() {
  const nav = useNavigate();
  const [g, setG] = useState<Game | null>(openGame);
  const [sheet, setSheet] = useState<'menu' | 'dice' | 'end' | null>(null);
  const [back, setBack] = useState<number | null>(null);
  const [lit, setLit] = useState<number | null>(null);
  const reel = useRef(0);
  useAwake(!!g);
  useEffect(() => { if (g) keepGame(g); }, [g]);
  useEffect(() => () => window.clearTimeout(reel.current), []);
  // A change on the back of a panel can end the run of taps shown on the front of another: look again a moment later.
  const [, look] = useState(0);
  useEffect(() => { const t = window.setTimeout(() => look((n) => n + 1), 2600); return () => window.clearTimeout(t); }, [g?.log]);
  const wasOut = useRef('');
  const st = g ? standings(g) : [];
  const outs = st.map((s) => (s.out ? 1 : 0)).join('');
  useEffect(() => { if (wasOut.current && outs.length === wasOut.current.length && [...outs].some((o, i) => o === '1' && wasOut.current[i] === '0')) play('ease'); wasOut.current = outs; }, [outs]);
  if (!g) return <Navigate to="/magic/play" replace />;

  const act: Act = (s, k, d, by) => setG((was) => {
    if (!was || !d && k !== 'monarch') return was;
    const at = standings(was)[s];
    // Nothing counted here goes below none.
    const n = k === 'poison' ? Math.max(d, -at.poison) : k === 'tax' ? Math.max(d, -at.tax) : k === 'dmg' ? Math.max(d, -at.dmg[by!]) : d;
    return n || k === 'monarch' ? happen(was, { s, k, d: n, by }) : was;
  });
  const { rows, turn } = seating(g.seats.length, g.around);
  const alone = lastStanding(g);

  const whoStarts = () => {
    setSheet(null); setBack(null);
    const pick = roll(g.seats.length) - 1;
    const land = () => { setLit(pick); play('go'); setG((was) => was && happen(was, { s: pick, k: 'first', d: 1 })); reel.current = window.setTimeout(() => setLit(null), 1700); };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { land(); return; }
    const hops = g.seats.length * 4 + pick;
    const hop = (n: number) => {
      if (n === hops) { land(); return; }
      setLit(n % g.seats.length); tick(); play('tick');
      reel.current = window.setTimeout(() => hop(n + 1), 55 + 300 * (n / hops) ** 3);
    };
    reel.current = window.setTimeout(() => hop(0), 260);
  };
  const end = async (winner: number | null) => {
    const done = finish(g, winner, localToday());
    await db.put(GAMES, done);
    keepGame(null);
    if (winner === 0) { play('success'); burst([HUES[0], '#ffffff', '#ffcf4a', '#22e3ff']); }
    nav(`/magic/play?game=${done.id}`, { replace: true });
  };
  const drop = async () => {
    if (!await ask('Drop this game?', { yes: 'Drop it', body: 'Its life totals are forgotten and it does not count in your record.', danger: true })) return;
    keepGame(null); nav('/magic/play', { replace: true });
  };

  return (
    <main className={`full-page table-page n${g.seats.length}`} onContextMenu={(e) => e.preventDefault()}>
      <h1 className="sr-only">Life counter</h1>
      <div className="seats" data-quiet style={{ gridTemplateRows: `repeat(${rows.length}, minmax(0, 1fr))` }}>
        {rows.map((r, k) => (
          <div className="seat-row" key={k}>
            {r.map((i) => <Panel key={i} g={g} i={i} st={st[i]} turn={turn[i]} lit={lit === i} back={back === i} onBack={(on) => setBack(on ? i : null)} act={act} />)}
          </div>
        ))}
      </div>
      <button type="button" className={`table-hub ${alone != null ? 'over' : ''}`} data-rows={rows.length} aria-label="Dice, undo and finish" onClick={() => setSheet(alone != null ? 'end' : 'menu')}>
        <i className="ink" data-ico={alone != null ? 'trophy' : 'list'} />
      </button>
      {sheet === 'menu' && (
        <Modal narrow onClose={() => setSheet(null)}>
          <div className="table-menu no-ico">
            <h2>{seconds(g) < 60 ? 'Just started' : `${clock(seconds(g))} in`}</h2>
            <div className="quick-tiles">
              <button type="button" className="quick-tile" disabled={!g.log.length} onClick={() => setG(undo(g))}><i className="ink" data-ico="undo" />Undo</button>
              <button type="button" className="quick-tile" onClick={() => setSheet('dice')}><i className="ink" data-ico="dice" />Dice</button>
              <button type="button" className="quick-tile" onClick={whoStarts}><i className="ink" data-ico="target" />Who starts</button>
            </div>
            <button type="button" className="btn primary wide-btn" onClick={() => setSheet('end')}>Finish the game</button>
            <button type="button" className="btn wide-btn" onClick={() => nav('/magic/play')}>Leave the table</button>
            <button type="button" className="btn ghost danger sm" onClick={() => void drop()}>Drop this game</button>
          </div>
        </Modal>
      )}
      {sheet === 'dice' && <DiceSheet onClose={() => setSheet(null)} />}
      {sheet === 'end' && (
        <Modal narrow onClose={() => setSheet(null)}>
          <div className="table-menu">
            <h2>Who won?</h2>
            <div className="who-won">
              {g.seats.map((s, i) => (
                <button type="button" key={i} className={alone === i ? 'on' : ''} style={{ '--c': HUES[s.hue] } as CSSProperties} onClick={() => void end(i)}>
                  <strong>{s.name}</strong><span>{st[i].out ? OUT_SAYS[st[i].out!] : `${st[i].life} life`}</span>
                </button>
              ))}
            </div>
            <button type="button" className="btn wide-btn" onClick={() => void end(null)}>No winner</button>
          </div>
        </Modal>
      )}
    </main>
  );
}
