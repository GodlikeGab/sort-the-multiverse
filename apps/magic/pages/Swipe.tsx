import { Gone, None } from '../../../shared/bits';
import { burst } from '../../../shared/burst';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ask } from '../../../shared/say';
import { play } from '../../../shared/sound';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { api, DECISION_META, projectCardImage, type Card, type Decision, type Project, type ProjectState, type RoundInfo } from '../api';
import { CATEGORIES, categoryOf } from '../cards';
import { CardModal } from '../components/CardModal';
import { Light } from '../components/Deck';
import { Disc } from '../components/Disc';
import { Heat, sparkle } from '../components/Forged';
import { LandPlan, LandPlate } from '../components/LandPlan';
import { ringOf } from '../components/Rounds';
import { Marks, Medallion, RoundStone, Ruler } from '../components/TableTop';
import { Threads } from '../components/Threads';
import { NoProjects, StreakNow } from '../components/Shared';
import { SwipeDeck, type SwipeDeckHandle } from '../components/SwipeDeck';
import { ChipBar } from '../components/ChipBar';

type Phase = 'swipe' | 'maybe' | 'summary' | 'batchDone';
/** Where the screen is. In shuffle mode, "swipe" means the batch still has cards. */
function phaseOf(s: ProjectState, shuffle: boolean): Phase {
  if (s.remaining > 0) {
    if (!shuffle) return 'swipe';
    return s.session && s.session.done < s.session.size ? 'swipe' : 'batchDone';
  }
  return s.maybe > 0 ? 'maybe' : 'summary';
}
/** Cards held ready with their pictures, and when to fetch more. */
const AHEAD = 30, LOW = 20;
/** Which cards the queue serves for a phase. */
const queueMode = (phase: Phase, shuffle: boolean) => (phase === 'maybe' ? 'maybe' : shuffle ? 'session' : 'swipe');
const BATCH = 100;

/** Local prediction of the state after a decision, so counters update instantly. */
function applyLocal(s: ProjectState, card: Card, from: Decision | null, to: Decision, inBatch: boolean): ProjectState {
  const n = { ...s };
  if (from) n[from]--;
  else {
    if (inBatch && n.session) n.session = { ...n.session, done: Math.min(n.session.size, n.session.done + 1) };
    const today = n.today.n + 1;
    n.today = { ...n.today, n: today, done: n.today.done || today >= n.today.goal };
    n.remaining--;
    n.reviewed++;
    if (card.isNew) n.newCount = Math.max(0, n.newCount - 1);
    const cat = categoryOf(card.typeLine);
    const t = n.byType[cat];
    if (t) n.byType = { ...n.byType, [cat]: { ...t, reviewed: t.reviewed + 1 } };
  }
  n[to]++;
  return n;
}

// Your shortcuts: Enter = keep, Space = cut, Down = maybe, Z = undo. The other arrows fill in the rest.
const KEYS: Record<string, Decision> = {
  Enter: 'keep', ArrowRight: 'keep',
  ' ': 'cut', ArrowLeft: 'cut',
  ArrowDown: 'maybe', ArrowUp: 'maybe',
};

/**
 * Rough time left, from the median gap between your recent swipes. The pace is
 * remembered per project, so the estimate is there as soon as you come back.
 */
function etaText(times: number[], remaining: number, pid: string): string | null {
  if (remaining <= 0) return null;
  const key = `stm.pace.${pid}`;
  let median = 0;
  if (times.length >= 8) {
    const gaps = times.slice(-31).map((t, i, a) => (i ? t - a[i - 1] : 0)).slice(1).sort((a, b) => a - b);
    median = Math.min(gaps[Math.floor(gaps.length / 2)], 30000);
    try { localStorage.setItem(key, String(median)); } catch { /* ignore */ }
  } else {
    try { median = Number(localStorage.getItem(key)) || 0; } catch { /* ignore */ }
  }
  if (!median) return null;
  const min = (remaining * median) / 60000;
  if (min < 1) return 'under a minute';
  return min < 90 ? `about ${Math.round(min)} min` : `about ${Math.round(min / 60)} hours`;
}

/** Today's count in a ring that fills up to the daily goal. */
function GoalRing({ today }: { today: ProjectState['today'] }) {
  return (
    <span className={`goal-ring ${today.done ? 'done' : ''}`} role="img" aria-label={today.done ? `Daily goal met, ${today.n} today` : `${today.n} of ${today.goal} today`}>
      <Marks p={today.done ? 1 : today.n / Math.max(1, today.goal)} n={40} thick={13} /><b data-roll>{today.n}</b>
    </span>
  );
}

const filterKey = (pid: string) => `stm.typeFilter.${pid}`;
function savedFilter(pid: string): string | null {
  try { return localStorage.getItem(filterKey(pid)); } catch { return null; }
}

/**
 * A round is decided: its ring in the stone closes, and what comes next stands under it. Come from its
 * last card (`fresh`) the stone is still red-hot and cools; once the cards fit in a deck it is quenched.
 */
function RoundEnd({ p, st, fresh, busy, onNext, onUndo, onLands, children }: { p: Project; st: ProjectState; fresh: boolean; busy: boolean; onNext: () => void; onUndo: () => void; onLands: () => void; children: ReactNode }) {
  const [rounds, setRounds] = useState<RoundInfo[] | null>(null);
  useEffect(() => { let alive = true; api.rounds(p.id).then((r) => alive && setRounds(r)).catch(() => {}); return () => { alive = false; }; }, [p.id, st]);
  useEffect(() => {
    if (!fresh || !st.keep) return;
    sparkle();
  }, []);
  const to = `/magic/projects/${p.id}`;
  const next = async () => {
    if (st.complete && !await ask(`Start temper ${st.round + 1}?`, { yes: 'Start', body: `You go through the ${st.keep.toLocaleString()} kept cards once more. Temper ${st.round} stays as it is.` })) return;
    onNext();
  };
  const on = <Disc big={!st.complete} ico="play" name={`Temper ${st.round + 1}`} say={`Start temper ${st.round + 1}`} onClick={() => void next()} disabled={!st.keep || busy} lit={st.complete ? 0 : 1} />;
  return (
    <main className="page round-end">
      <Light src={projectCardImage(p)} colors={p.commander?.colorIdentity} />
      <Link to={to} className="back-link">‹ Project</Link>
      <div className={fresh && st.keep ? `tempered ${st.complete ? 'quenched' : ''}` : 'tempered'}>
        {rounds ? <RoundStone heat={rounds.length} rings={rounds.map(ringOf)} at={rounds.length - 1}><b>{st.keep.toLocaleString()}</b><small>kept</small></RoundStone> : <span className="round-stone" />}
        {fresh && st.keep > 0 && <Heat quench={st.complete} />}
      </div>
      <h1>{st.complete && st.keep ? 'The deck is forged' : `Temper ${st.round} is done`}</h1>
      {children}
      {st.keep ? <p className="muted">{st.complete ? `That fits in a deck, with ${p.room - st.keep} basic land${p.room - st.keep === 1 ? '' : 's'}` : `${st.cut.toLocaleString()} of ${st.total.toLocaleString()} cards cut`}</p> : <None ico="cards">Nothing was kept. Bring cards back from the cut ones, or undo.</None>}
      {st.keep > 0 && !st.complete && <LandPlate p={p} onOpen={onLands} />}
      <div className="discs">
        <Disc ico="undo" name="Undo" onClick={onUndo} />
        {st.complete ? <Disc big to={to} ico="check" name="The deck" lit={1} tone="done" /> : on}
        {st.complete ? on : <Disc to={to} ico="list" name="Cards" say="The cards of the temper" />}
      </div>
      {st.keep > 0 && (
        <div className="narrowing" role="img" aria-label={`${st.total} cards in, ${st.cut} cut, ${st.keep} kept`}>
          <strong>{st.total.toLocaleString()}</strong><span>cards</span>
          <Threads total={st.total} kept={st.keep} to={st.keep / Math.max(1, st.total)} h={128} />
          <strong className="figure">{st.keep.toLocaleString()}</strong><span>kept, {st.cut.toLocaleString()} cut</span>
        </div>
      )}
    </main>
  );
}

/** The route: switching between "in order" and "shuffle" mounts a fresh screen. */
export function SwipeRoute() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const shuffle = params.get('mode') === 'shuffle';
  return <Swipe key={`${id}-${shuffle}`} pid={id!} shuffle={shuffle} />;
}

/** #/magic/shuffle, a tab once: straight into the daily shuffle of the first project in the priority order. */
export function Shuffle() {
  const [id, setId] = useState<number | null | 'none'>(null);
  useEffect(() => { api.projects().then((ps) => setId(ps[0]?.id ?? 'none')).catch(() => setId('none')); }, []);
  if (id === null) return <main className="page"><div className="spinner" /></main>;
  return id === 'none' ? <NoProjects /> : <Swipe pid={String(id)} shuffle />;
}

function Swipe({ pid, shuffle }: { pid: string; shuffle: boolean }) {
  const [project, setProject] = useState<Project | null>(null);
  const [st, setSt] = useState<ProjectState | null>(null);
  const [queue, setQueue] = useState<Card[]>([]);
  // The type filter belongs to the ordered mode; a shuffle batch covers every type.
  const [cat, setCatState] = useState<string | null>(() => (shuffle ? null : savedFilter(pid)));
  const [loaded, setLoaded] = useState<{ phase: Phase; cat: string | null } | null>(null);
  const [info, setInfo] = useState<Card | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState(false); // the sheet with the basic lands
  const [starting, setStarting] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [landed, setLanded] = useState<{ d: Decision; n: number } | null>(null); // the pile the last card went to
  const [back, setBack] = useState<{ id: string; from: Decision; n: number } | null>(null); // the card an undo brings back
  const last = useRef(false); // the round was closed here, a moment ago
  const times = useRef<number[]>([]); // when each swipe of this session happened
  const deck = useRef<SwipeDeckHandle>(null);

  const setCat = (c: string | null) => {
    setCatState(c);
    try { c ? localStorage.setItem(filterKey(pid), c) : localStorage.removeItem(filterKey(pid)); } catch { /* ignore */ }
  };

  // All writes go through one chain so they are saved in order.
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const pending = useRef(0);
  const done = useRef(new Set<string>()); // decided locally; never re-queue these
  const run = useCallback(<T,>(fn: () => Promise<T>): Promise<T> => {
    // With nothing before it, it starts at once: the page one leaves for then counts it too.
    const p = pending.current++ ? chain.current.then(fn) : fn();
    chain.current = p.catch(() => {});
    return p
      .then((r) => { setError(null); return r; }, (e: Error) => { setError(e.message); throw e; })
      .finally(() => { pending.current--; });
  }, []);
  /** Only trust saved counters once nothing else is in flight. */
  const settle = useCallback((s: ProjectState) => { if (pending.current <= 0) setSt(s); }, []);

  const loadQueue = useCallback((phase: Phase, c: string | null) => {
    if (phase === 'summary' || phase === 'batchDone') { setQueue([]); setLoaded({ phase, cat: c }); return Promise.resolve(); }
    return run(() => api.queue(pid, queueMode(phase, shuffle), AHEAD, c)).then((r) => {
      done.current.clear();
      setQueue(r.cards);
      setLoaded({ phase, cat: c });
      settle(r.state);
    }).catch(() => {});
  }, [pid, run, settle, shuffle]);

  useEffect(() => {
    api.project(pid).then(async (p) => {
      // Opening the shuffle with no batch in progress deals a fresh one.
      const s = p.state;
      if (shuffle && s && s.remaining > 0 && (!s.session || s.session.done >= s.session.size)) p = await api.startShuffle(pid, BATCH);
      setProject(p);
      if (p.state) setSt(p.state);
    }).catch((e) => setError(e.message));
  }, [pid, shuffle]);

  const phase = st ? phaseOf(st, shuffle) : null;

  // Entering a phase, or changing the type filter, loads the matching cards.
  useEffect(() => {
    if (phase && (!loaded || loaded.phase !== phase || loaded.cat !== cat)) void loadQueue(phase, cat);
  }, [phase, cat, loaded, loadQueue]);

  // The stone grows hot towards the day's goal. Straight on the element, once a card: nothing is drawn again.
  const heat = project?.dailyGoal && st ? (st.today.done ? 1 : (st.today.n / Math.max(1, st.today.goal)) ** 1.3 * 0.9) : 0, pileThere = queue.length > 0;
  useEffect(() => { const el = document.querySelector<SVGElement>('.swipe-stone .tt-heat'); if (el) el.style.opacity = heat.toFixed(3); }, [heat, pileThere]);

  const decide = useCallback((card: Card, d: Decision) => {
    const from: Decision | null = phase === 'maybe' ? 'maybe' : null;
    // The card that reaches today's goal gets a moment of celebration.
    if (!from && project?.dailyGoal && st && !st.today.done && st.today.n + 1 >= st.today.goal) {
      setCelebrate(true);
      burst(['#46f08d', '#22e3ff', '#ffffff']);
      play('success');
      try { navigator.vibrate?.([30, 60, 30]); } catch { /* not supported */ }
      window.setTimeout(() => setCelebrate(false), 2600);
    }
    last.current = !!st && (from ? st.maybe === 1 && !st.remaining : st.remaining === 1 && !st.maybe && d !== 'maybe');
    setSt((s) => s && applyLocal(s, card, from, d, shuffle && !from));
    setLanded((l) => ({ d, n: (l?.n ?? 0) + 1 }));
    done.current.add(card.id);
    if (!from) times.current.push(Date.now());
    const ready = queue.length - 1;
    setQueue((q) => q.filter((c) => c.id !== card.id));
    // One that could not be saved comes back on the pile.
    run(() => api.swipe(pid, card.id, d)).then((r) => settle(r.state)).catch(() => setLoaded(null));
    // Top up the queue in the background.
    if (phase && phase !== 'summary' && phase !== 'batchDone' && ready < LOW) {
      const mode = queueMode(phase, shuffle);
      run(() => api.queue(pid, mode, AHEAD, cat)).then((r) => {
        setQueue((q) => {
          if (q.length >= AHEAD - 4) return q;
          const have = new Set(q.map((c) => c.id));
          return [...q, ...r.cards.filter((c) => !have.has(c.id) && !done.current.has(c.id))];
        });
        settle(r.state);
      }).catch(() => {});
    }
  }, [phase, pid, cat, queue.length, run, settle, shuffle, st, project]);

  const undo = useCallback(() => {
    deck.current?.settle(); // a card thrown a moment ago is the one to undo
    run(async () => {
      const r = await api.undo(pid);
      const next = phaseOf(r.state, shuffle);
      const cards = next === 'summary' || next === 'batchDone' ? [] : (await api.queue(pid, queueMode(next, shuffle), AHEAD, cat)).cards;
      return { r, next, cards };
    }).then(({ r, next, cards }) => {
      done.current.clear();
      // Bring the undone card back on top even if the type filter would hide it.
      const first = r.undone?.to === null && next === 'swipe' ? r.undone.card : null;
      const list = first ? [first, ...cards.filter((c) => c.id !== first.id)] : cards;
      const came = r.undone?.card && list[0]?.id === r.undone.card.id ? r.undone : null;
      setSt(r.state);
      setQueue(list);
      if (came?.card && came.from) setBack((b) => ({ id: came.card!.id, from: came.from!, n: (b?.n ?? 0) + 1 }));
      setLoaded({ phase: next, cat });
    }).catch(() => {});
  }, [pid, cat, run, shuffle]);

  const deal = () => {
    run(() => api.startShuffle(pid, BATCH)).then((p) => {
      setProject(p);
      setLoaded(null);
      if (p.state) setSt(p.state);
    }).catch(() => {});
  };

  const nextRound = () => {
    setStarting(true);
    run(() => api.nextRound(pid)).then((p) => {
      setProject(p);
      setLoaded(null);
      if (p.state) setSt(p.state);
    }).catch(() => {}).finally(() => setStarting(false));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (info || plan) return; // the dialog handles its own keys
      const d = KEYS[e.key];
      if (d) {
        e.preventDefault();
        // Enter and Space would also "click" whichever button was tapped last.
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        deck.current?.swipe(d);
      }
      else if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') { e.preventDefault(); undo(); }
      else if (e.key === 'f' || e.key === 'F') deck.current?.flip();
      else if (e.key === 'i' || e.key === 'I') { if (queue[0]) setInfo(queue[0]); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, info, queue]);

  if (error && !st) return <Gone to="/magic/projects" back="Projects" ico="cards">{error}</Gone>;
  // Its cards are still being fetched, or could not be: its own page says how far that is.
  if (project && !project.state) return <Navigate to={`/magic/projects/${pid}`} replace />;
  if (!project || !st || !phase) return <main className="page"><div className="spinner" /></main>;

  const allowed: Decision[] = phase === 'maybe' ? ['keep', 'cut'] : ['keep', 'cut', 'maybe'];
  const batch = shuffle && phase !== 'maybe' && phase !== 'summary' ? st.session : null;
  const part = batch ? batch.done / batch.size : st.total ? st.reviewed / st.total : 0;
  const canUndo = st.reviewed > 0;
  const types = CATEGORIES.filter((c) => st.byType[c]);
  const ready = loaded?.phase === phase && loaded.cat === cat;
  const eta = phase === 'swipe' ? etaText(times.current, batch ? batch.size - batch.done : st.remaining, pid) : null;
  const typeDone = phase === 'swipe' && ready && !!cat && queue.length === 0;

  const kind = cat && phase === 'swipe' ? st.byType[cat] : null;
  const title = phase === 'maybe' ? 'The maybes' : shuffle ? 'Daily shuffle' : project.name;
  const under = phase === 'maybe' ? `${st.maybe.toLocaleString()} left, keep or cut each one`
    : phase === 'batchDone' ? project.name
    : [batch ? `${batch.done} of ${batch.size}` : kind ? `${kind.reviewed.toLocaleString()} of ${kind.total.toLocaleString()} decided` : `${st.remaining.toLocaleString()} left`, kind ? null : eta].filter(Boolean).join(', ');
  const landPlan = plan && <LandPlan p={{ ...project, state: st }} onSaved={(x) => { setProject(x); if (x.state) settle(x.state); }} onClose={() => setPlan(false)} />;
  const undoBar = (
    <div className="undo-row">
      <button type="button" className="info-btn lands-btn" onClick={() => setPlan(true)} aria-label={project.lands ? `Basic lands, ${project.lands}` : 'Basic lands'} title="Basic lands">{project.lands ? <b>{project.lands}</b> : <i className="ink" data-ico="hills" aria-hidden />}</button>
      <button type="button" className="undo-bar" onClick={undo} disabled={!canUndo} title="Undo (Z)"><i className="ink" data-ico="undo" aria-hidden />Undo</button>
      {phase !== 'batchDone' && <button type="button" className="info-btn" onClick={() => queue[0] && setInfo(queue[0])} disabled={!queue.length} aria-label="Read the card" title="Read the card (I)">i</button>}
    </div>
  );
  const header = (
    <header className="swipe-head">
      <Link to={`/magic/projects/${pid}`} className="round" aria-label="Back to the project"><i className="back-arrow" aria-hidden /></Link>
      <h1><span>{title}</span><small>{under}</small></h1>
      {project.dailyGoal ? <GoalRing today={st.today} /> : <span className="goal-ring" />}
      <Ruler p={kind ? kind.reviewed / Math.max(1, kind.total) : part} />
    </header>
  );

  if (phase === 'summary') {
    return <>{landPlan}<RoundEnd p={project} st={st} fresh={last.current} busy={starting} onNext={nextRound} onUndo={undo} onLands={() => setPlan(true)}>{error && <p className="error small mid-line">{error}</p>}</RoundEnd></>;
  }

  if (phase === 'batchDone') {
    return (
      <main className="swipe-page">
        {header}
        <div className="stage">
          <div className="batch-done">
            <Medallion lit={100} done><i className="ink" data-ico="check" aria-hidden /></Medallion>
            <h2>{st.today.done && project.dailyGoal ? 'Today’s goal is met' : 'The batch is done'}</h2>
            <p className="muted">{st.remaining.toLocaleString()} left in temper {st.round}</p>
            <div className="lead-acts">
              <button type="button" className="btn primary" onClick={deal}>Deal another {Math.min(BATCH, st.remaining)}</button>
              <Link className="btn" to={`/magic/projects/${pid}/swipe`}>Continue in order</Link>
            </div>
          </div>
        </div>
        {undoBar}
        {landPlan}
      </main>
    );
  }

  return (
    <main className="swipe-page">
      {header}
      {phase === 'swipe' && !shuffle && types.length > 1 && (
        <ChipBar label="Only one card type" at={cat}>
          <button type="button" className={`type-chip ${!cat ? 'on' : ''}`} aria-pressed={!cat} onClick={() => setCat(null)}>All</button>
          {types.map((c) => {
            const n = st.byType[c].total - st.byType[c].reviewed;
            return <button key={c} type="button" className={`type-chip ${cat === c ? 'on' : ''}`} aria-pressed={cat === c} aria-label={`${c}, ${n} left`} onClick={() => setCat(cat === c ? null : c)}>{c}<span>{n || <i className="ink" data-ico="check" aria-hidden />}</span></button>;
          })}
        </ChipBar>
      )}
      <div className="stage">
        {queue.length ? (
          <SwipeDeck ref={deck} cards={queue} waiting={(phase === 'maybe' ? st.maybe : batch ? batch.size - batch.done : kind ? kind.total - kind.reviewed : st.remaining) - 1} allowed={allowed} back={back} onDecide={decide} onInfo={setInfo} />
        ) : typeDone ? (
          <div className="batch-done">
            <Medallion lit={100} done><i className="ink" data-ico="check" aria-hidden /></Medallion>
            <h2>{cat} are done</h2>
            <p className="muted">{st.remaining.toLocaleString()} of other types left this temper</p>
            <div className="lead-acts"><button type="button" className="btn primary" onClick={() => setCat(null)}>Continue with the rest</button></div>
          </div>
        ) : (
          <div className="spinner" />
        )}
      </div>
      {error && <p className="error small mid-line">{error}</p>}
      {/* Reminders of what each swipe direction means, with what each pile holds. They react to a
          mouse click (for a computer) but not to touch, so a stray thumb cannot decide a card. */}
      <div className="legend">
        {(['cut', 'maybe', 'keep'] as Decision[]).filter((d) => allowed.includes(d)).map((d) => (
          <button key={d} type="button" className={`dir ${d}`} tabIndex={-1} onClick={() => deck.current?.swipe(d)} disabled={!queue.length}>
            {landed?.d === d && <u key={landed.n} aria-hidden />}<i aria-hidden />{DECISION_META[d].label}<span data-roll>{st[d].toLocaleString()}</span>
          </button>
        ))}
      </div>
      {undoBar}
      <p className="kbd-hint">
        <kbd>Enter</kbd>keep <kbd>Space</kbd>cut
        {phase === 'swipe' && <> <kbd>Down</kbd>maybe</>}
        {' '}<kbd>Z</kbd>undo <kbd>F</kbd>flip <kbd>I</kbd>read
      </p>
      {landPlan}
      {info && <CardModal card={info} pid={pid} onClose={() => setInfo(null)} onNote={(note) => setQueue((q) => q.map((c) => (c.id === info.id ? { ...c, note: note || undefined } : c)))} />}
      {celebrate && (
        <div className="celebrate" role="status" onClick={() => setCelebrate(false)}>
          <Medallion lit={100} done><b>{st.today.goal}</b></Medallion>
          <strong>Today’s goal is met</strong>
          <StreakNow />
        </div>
      )}
    </main>
  );
}
