import { Gone } from '../../../shared/bits';
import { burst } from '../../../shared/burst';
import { useCallback, useEffect, useRef, useState } from 'react';
import { play } from '../../../shared/sound';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, DECISION_META, projectCardImage, type Card, type Decision, type Project, type ProjectState } from '../api';
import { CATEGORIES, categoryOf } from '../cards';
import { CardModal } from '../components/CardModal';
import { Light, Stack } from '../components/Deck';
import { Marks, Medallion, OnTable } from '../components/TableTop';
import { Threads } from '../components/Threads';
import { CardList, ExportBox, MoveButtons } from '../components/Shared';
import { RoundStoryCard } from '../components/RoundStory';
import { SwipeDeck, type SwipeDeckHandle } from '../components/SwipeDeck';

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

/** The route: switching between "in order" and "shuffle" mounts a fresh screen. */
export default function SwipeRoute() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const shuffle = params.get('mode') === 'shuffle';
  const words = shuffle ? '' : (params.get('words') ?? '').trim();
  return <Swipe key={`${id}-${shuffle}-${words}`} pid={id!} shuffle={shuffle} words={words} />;
}

/** `words`: only the cards that have these words on them (from *Find a card*). */
function Swipe({ pid, shuffle, words }: { pid: string; shuffle: boolean; words: string }) {
  const [project, setProject] = useState<Project | null>(null);
  const [st, setSt] = useState<ProjectState | null>(null);
  const [queue, setQueue] = useState<Card[]>([]);
  // The type filter belongs to the ordered mode; a shuffle batch covers every type.
  const [cat, setCatState] = useState<string | null>(() => (shuffle || words ? null : savedFilter(pid)));
  const [left, setLeft] = useState(0); // cards with those words still to decide
  const [loaded, setLoaded] = useState<{ phase: Phase; cat: string | null } | null>(null);
  const [info, setInfo] = useState<Card | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [listVersion, setListVersion] = useState(0);
  const [showCuts, setShowCuts] = useState(false);
  const [starting, setStarting] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [mile, setMile] = useState(0); // 25, 50, 75… today: a small cheer on the way to the goal
  const [landed, setLanded] = useState<{ d: Decision; n: number } | null>(null); // the pile the last card went to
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
    pending.current++;
    const p = chain.current.then(fn);
    chain.current = p.catch(() => {});
    return p
      .catch((e: Error) => { setError(e.message); throw e; })
      .finally(() => { pending.current--; });
  }, []);
  /** Only trust saved counters once nothing else is in flight. */
  const settle = useCallback((s: ProjectState) => { if (pending.current <= 0) setSt(s); }, []);

  const loadQueue = useCallback((phase: Phase, c: string | null) => {
    if (phase === 'summary') { setQueue([]); setLoaded({ phase, cat: c }); return Promise.resolve(); }
    if (phase === 'batchDone') { setQueue([]); setLoaded({ phase, cat: c }); return Promise.resolve(); }
    return run(() => api.queue(pid, queueMode(phase, shuffle), AHEAD, c, words)).then((r) => {
      done.current.clear();
      setQueue(r.cards);
      setLeft(r.left);
      setLoaded({ phase, cat: c });
      settle(r.state);
    }).catch(() => {});
  }, [pid, run, settle, shuffle, words]);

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
    if (!from && project?.dailyGoal && st && (st.today.n + 1) % 25 === 0 && st.today.n + 1 !== st.today.goal) {
      setMile(st.today.n + 1);
      play('success');
      window.setTimeout(() => setMile(0), 1500);
    }
    setSt((s) => s && applyLocal(s, card, from, d, shuffle && !from));
    setLanded((l) => ({ d, n: (l?.n ?? 0) + 1 }));
    done.current.add(card.id);
    if (!from) times.current.push(Date.now());
    const ready = queue.length - 1;
    setLeft((n) => Math.max(0, n - 1));
    setQueue((q) => q.filter((c) => c.id !== card.id));
    run(() => api.swipe(pid, card.id, d)).then((r) => settle(r.state)).catch(() => {});
    // Top up the queue in the background.
    if (phase && phase !== 'summary' && phase !== 'batchDone' && ready < LOW) {
      const mode = queueMode(phase, shuffle);
      run(() => api.queue(pid, mode, AHEAD, cat, words)).then((r) => {
        setQueue((q) => {
          if (q.length >= AHEAD - 4) return q;
          const have = new Set(q.map((c) => c.id));
          return [...q, ...r.cards.filter((c) => !have.has(c.id) && !done.current.has(c.id))];
        });
        settle(r.state);
      }).catch(() => {});
    }
  }, [phase, pid, cat, queue.length, run, settle, shuffle, st, project, words]);

  const undo = useCallback(() => {
    run(async () => {
      const r = await api.undo(pid);
      const next = phaseOf(r.state, shuffle);
      const q = next === 'summary' || next === 'batchDone' ? { cards: [], left: 0 } : await api.queue(pid, queueMode(next, shuffle), AHEAD, cat, words);
      return { r, next, cards: q.cards, left: q.left };
    }).then(({ r, next, cards, left }) => {
      done.current.clear();
      setLeft(left);
      // Bring the undone card back on top even if the type filter would hide it.
      const back = r.undone?.to === null && next === 'swipe' ? r.undone.card : null;
      setSt(r.state);
      setQueue(back ? [back, ...cards.filter((c) => c.id !== back.id)] : cards);
      setLoaded({ phase: next, cat });
      setListVersion((v) => v + 1);
    }).catch(() => {});
  }, [pid, cat, run, shuffle, words]);

  const move = (card: Card, d: Decision, close: () => void) => {
    run(() => api.swipe(pid, card.id, d)).then((r) => {
      setSt(r.state);
      setListVersion((v) => v + 1);
      close();
    }).catch(() => {});
  };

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
      setShowCuts(false);
      setLoaded(null);
      if (p.state) setSt(p.state);
    }).catch(() => {}).finally(() => setStarting(false));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (info) return; // the dialog handles its own keys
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

  if (error && !st) return <Gone to="/magic/projects" back="Projects">{error}</Gone>;
  if (!project || !st || !phase) return <main className="page"><div className="spinner" /></main>;

  const allowed: Decision[] = phase === 'maybe' ? ['keep', 'cut'] : ['keep', 'cut', 'maybe'];
  const batch = shuffle && phase !== 'maybe' && phase !== 'summary' ? st.session : null;
  const pct = batch ? (batch.done / batch.size) * 100 : st.total ? (st.reviewed / st.total) * 100 : 0;
  const canUndo = st.reviewed > 0;
  const types = CATEGORIES.filter((c) => st.byType[c]);
  const ready = loaded?.phase === phase && loaded.cat === cat;
  const eta = phase === 'swipe' ? etaText(times.current, batch ? batch.size - batch.done : words ? left : st.remaining, pid) : null;
  const typeDone = phase === 'swipe' && ready && !!(cat || words) && queue.length === 0;

  const plain = words.replace(/"/g, '');
  const kind = cat && phase === 'swipe' ? st.byType[cat] : null;
  const title = phase === 'maybe' ? 'The maybes' : shuffle ? 'Daily shuffle' : words ? `“${plain}”` : project.name;
  const under = phase === 'maybe' ? `${st.maybe.toLocaleString()} left, keep or cut each one`
    : phase === 'batchDone' ? project.name
    : [batch ? `${batch.done} of ${batch.size}` : kind ? `${kind.reviewed.toLocaleString()} of ${kind.total.toLocaleString()} decided` : `${(words ? left : st.remaining).toLocaleString()} left`, kind ? null : eta].filter(Boolean).join(', ');
  const undoBar = (
    <div className="undo-row">
      <button type="button" className="undo-bar" onClick={undo} disabled={!canUndo} title="Undo (Z)"><i className="ink" data-ico="undo" aria-hidden />Undo</button>
      {phase !== 'batchDone' && <button type="button" className="info-btn" onClick={() => queue[0] && setInfo(queue[0])} disabled={!queue.length} aria-label="Read the card" title="Read the card (I)">i</button>}
    </div>
  );
  const header = (
    <header className="swipe-head">
      <Link to={`/magic/projects/${pid}`} className="round" aria-label="Back to the project"><i className="back-arrow" aria-hidden /></Link>
      <h1><span>{title}</span><small>{under}</small></h1>
      {project.dailyGoal ? <GoalRing today={st.today} /> : <span className="goal-ring" />}
      <div className="progress" aria-hidden><span style={{ width: `${kind ? (kind.reviewed / Math.max(1, kind.total)) * 100 : pct}%` }} /></div>
    </header>
  );

  if (phase === 'summary') {
    return (
      <main className="page round-end">
        <Light src={projectCardImage(project)} />
        <Link to={`/magic/projects/${pid}`} className="back-link">‹ Project</Link>
        <OnTable colors={project.commander?.colorIdentity} lit={100}><span className="lead-card"><Stack art={projectCardImage(project)} n={project.state?.keep} /></span></OnTable>
        <h1>Round {st.round} is done</h1>
        <div className="narrowing" role="img" aria-label={`${st.total} cards in, ${st.cut} cut, ${st.keep} kept`}>
          <strong>{st.total.toLocaleString()}</strong><span>cards</span>
          <Threads total={st.total} kept={st.keep} to={st.keep / Math.max(1, st.total)} h={128} />
          <strong className="figure">{st.keep.toLocaleString()}</strong><span>kept, {st.cut.toLocaleString()} cut</span>
        </div>
        {error && <p className="error small mid-line">{error}</p>}
        {st.keep === 0 && <p className="muted small mid-line">Nothing was kept. Bring cards back from the cut list, or undo.</p>}
        <div className="lead-acts no-ico"><button type="button" className="btn primary" disabled={st.keep === 0 || starting} onClick={nextRound}>Start round {st.round + 1}</button></div>
        <div className="quick-tiles acts">
          <button type="button" className="quick-tile" onClick={undo} disabled={!canUndo}><i className="ink" data-ico="undo" aria-hidden />Undo</button>
          <Link className="quick-tile" to={`/magic/projects/${pid}/rounds/${st.round}`}><i className="ink" data-ico="list" aria-hidden />The lists</Link>
          {st.keep > 0 && <Link className="quick-tile" to={`/magic/projects/${pid}/printings`}><i className="ink" data-ico="image" aria-hidden />Printings</Link>}
        </div>

        <RoundStoryCard project={{ ...project, state: st }} />
        {st.keep > 0 && <><h2 className="sec-head">The decklist</h2><ExportBox projectId={pid} version={`${st.keep}-${st.round}-${st.complete}`} quiet /></>}
        {st.cut > 0 && <>
          <h2 className="sec-head">What you cut</h2>
          {showCuts ? (
            <CardList projectId={pid} round={st.round} list="cut" version={listVersion}
              action={(card, close) => <MoveButtons current="cut" onMove={(d) => move(card, d, close)} />} />
          ) : <button type="button" className="btn wide-btn" onClick={() => setShowCuts(true)}>Look over the {st.cut.toLocaleString()} cut card{st.cut === 1 ? '' : 's'}</button>}
        </>}
      </main>
    );
  }

  if (phase === 'batchDone') {
    return (
      <main className="swipe-page">
        {header}
        <div className="stage">
          <div className="batch-done">
            <Medallion lit={100} done><i className="ink" data-ico="check" aria-hidden /></Medallion>
            <h2>{st.today.done && project.dailyGoal ? 'Today’s goal is met' : 'The batch is done'}</h2>
            <p className="muted">{st.remaining.toLocaleString()} left in round {st.round}</p>
            <div className="lead-acts no-ico">
              <button type="button" className="btn primary" onClick={deal}>Deal another {Math.min(BATCH, st.remaining)}</button>
              <Link className="btn" to={`/magic/projects/${pid}/swipe`}>Continue in order</Link>
            </div>
          </div>
        </div>
        {undoBar}
      </main>
    );
  }

  return (
    <main className="swipe-page">
      {header}
      {phase === 'swipe' && !shuffle && !words && types.length > 1 && (
        <div className="type-bar" role="group" aria-label="Only one card type">
          <button type="button" className={`type-chip ${!cat ? 'on' : ''}`} aria-pressed={!cat} onClick={() => setCat(null)}>All</button>
          {types.map((c) => {
            const n = st.byType[c].total - st.byType[c].reviewed;
            return <button key={c} type="button" className={`type-chip ${cat === c ? 'on' : ''}`} aria-pressed={cat === c} aria-label={`${c}, ${n} left`} onClick={() => setCat(cat === c ? null : c)}>{c}<span>{n || <i className="ink" data-ico="check" aria-hidden />}</span></button>;
          })}
        </div>
      )}
      <div className="stage">
        {queue.length ? (
          <SwipeDeck ref={deck} cards={queue} waiting={(phase === 'maybe' ? st.maybe : batch ? batch.size - batch.done : kind ? kind.total - kind.reviewed : words ? left : st.remaining) - 1} allowed={allowed} onDecide={decide} onInfo={setInfo} />
        ) : typeDone ? (
          <div className="batch-done">
            <Medallion lit={100} done><i className="ink" data-ico="check" aria-hidden /></Medallion>
            <h2>{words ? `Every card with “${plain}” is decided` : `${cat} are done`}</h2>
            <p className="muted">{st.remaining.toLocaleString()} {words ? 'others' : 'of other types'} left this round</p>
            <div className="lead-acts no-ico">
              {words ? <Link className="btn primary" to={`/magic/projects/${pid}/swipe`} replace>Continue with the rest</Link>
                : <button type="button" className="btn primary" onClick={() => setCat(null)}>Continue with the rest</button>}
            </div>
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
        {phase === 'swipe' && <> <kbd>↓</kbd>maybe</>}
        {' '}<kbd>Z</kbd>undo <kbd>F</kbd>flip <kbd>I</kbd>read
      </p>
      {info && <CardModal card={info} pid={pid} onClose={() => setInfo(null)} onNote={(note) => setQueue((q) => q.map((c) => (c.id === info.id ? { ...c, note: note || undefined } : c)))} />}
      {mile > 0 && !celebrate && <div className="mile" key={mile} role="status"><Medallion lit={mile}><b>{mile}</b><small>today</small></Medallion></div>}
      {celebrate && (
        <div className="celebrate" role="status" onClick={() => setCelebrate(false)}>
          <Medallion lit={100} done><b>{st.today.goal}</b></Medallion>
          <strong>Today’s goal is met</strong>
        </div>
      )}
    </main>
  );
}
