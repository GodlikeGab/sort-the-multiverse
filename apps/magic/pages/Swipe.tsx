import { Gone } from '../../../shared/bits';
import { burst } from '../../../shared/burst';
import { useCallback, useEffect, useRef, useState } from 'react';
import { play } from '../../../shared/sound';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, DECISION_META, type Card, type Decision, type Project, type ProjectState } from '../api';
import { CATEGORIES, categoryOf } from '../cards';
import { CardModal } from '../components/CardModal';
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
  return min < 90 ? `about ${Math.round(min)} min` : `about ${(min / 60).toFixed(1)} h`;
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
      burst(['#39ff14', '#00e5ff', '#ffffff']);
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

  const header = (
    <div className="swipe-head">
      <div className="top">
        <Link to={`/magic/projects/${pid}`} className="back" aria-label="Project page">‹</Link>
        <span className="name">{project.name}</span>
        {batch
          ? <span className="round-pill">Shuffle {batch.done}/{batch.size}</span>
          : words && phase === 'swipe' ? <span className="round-pill words-pill">“{words.replace(/"/g, '')}” · {left.toLocaleString()}</span>
          : <span className="round-pill">Round {st.round}</span>}
        {project?.dailyGoal && <span className={`goal-pill ${st.today.done ? 'done' : ''}`} title="Daily goal">
          {st.today.done ? '✓ Today' : `Today ${st.today.n}/${st.today.goal}`}
        </span>}
      </div>
      <div className="progress" aria-hidden><span style={{ width: `${pct}%`, background: 'var(--accent)' }} /></div>
      <div className="stats">
        <span><strong>{st.reviewed.toLocaleString()}</strong> of {st.total.toLocaleString()} reviewed</span>
        <span><strong>{st.remaining.toLocaleString()}</strong> left</span>
        <span style={{ color: 'var(--keep)' }}><strong>{st.keep.toLocaleString()}</strong> kept</span>
        {st.maybe > 0 && <span style={{ color: 'var(--maybe)' }}>{st.maybe} maybe</span>}
        {eta && <span className="eta">{eta} left{batch ? ' in this batch' : words ? ' with these words' : ''} at your pace</span>}
      </div>
    </div>
  );

  if (phase === 'summary') {
    const endWide = (14 + (st.keep / Math.max(1, st.total)) * 86) / 2; // half the funnel's mouth, in %
    return (
      <main className="page" style={{ maxWidth: 760 }}>
        {header}
        <section className="round-end">
          <span className="label">Round {st.round} finished</span>
          <div className="round-funnel" role="img" aria-label={`${st.total} cards in, ${st.keep} kept`}>
            <i style={{ clipPath: `polygon(0 0, 100% 0, ${50 + endWide}% 100%, ${50 - endWide}% 100%)` }} />
            <strong>{st.total.toLocaleString()}</strong>
            <span className="small">{st.cut.toLocaleString()} cut</span>
          </div>
          <div className="funnel-end"><strong>{st.keep.toLocaleString()}</strong><span>kept</span></div>
          {error && <p className="error small">{error}</p>}
          <button className="btn primary" disabled={st.keep === 0 || starting} onClick={nextRound}>Start round {st.round + 1}</button>
          <div className="round-acts">
            <Link className="btn" to={`/magic/projects/${pid}/rounds/${st.round}`}>All lists</Link>
            {st.keep > 0 && <Link className="btn" to={`/magic/projects/${pid}/printings`}>Printings</Link>}
          </div>
          <button className="btn ghost sm" onClick={undo} disabled={!canUndo}>↶ Undo</button>
          {st.keep === 0 && <p className="muted small">Nothing was kept. Move cards back from the cut list below, or undo.</p>}
        </section>

        <div style={{ marginTop: 14 }}><RoundStoryCard project={{ ...project, state: st }} /></div>

        {st.keep > 0 && (
          <div className="panel" style={{ marginTop: 14 }}>
            <h2 style={{ marginBottom: 10 }}>Decklist</h2>
            <ExportBox projectId={pid} version={`${st.keep}-${st.round}-${st.complete}`} />
          </div>
        )}

        <div className="panel" style={{ marginTop: 14 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2>Cut this round <span className="muted">({st.cut})</span></h2>
            {st.cut > 0 && (
              <button className="btn sm" onClick={() => setShowCuts((s) => !s)}>{showCuts ? 'Hide' : 'Review & rescue'}</button>
            )}
          </div>
          {showCuts && (
            <div style={{ marginTop: 14 }}>
              <CardList projectId={pid} round={st.round} list="cut" version={listVersion}
                action={(card, close) => <MoveButtons current="cut" onMove={(d) => move(card, d, close)} />} />
            </div>
          )}
        </div>
      </main>
    );
  }

  if (phase === 'batchDone') {
    return (
      <main className="swipe-page">
        {header}
        <div className="stage">
          <div className="empty batch-done">
            <h2>Batch done</h2>
            {project?.dailyGoal && st.today.done && <div className="daily-today done" style={{ fontSize: '1.05rem' }}>✓ Daily goal done</div>}
            <p>{batch ? `${batch.done} of ${batch.size}` : 'All'} cards in this batch are decided. {st.remaining.toLocaleString()} left in round {st.round}.</p>
            <div className="stack" style={{ gap: 10, alignItems: 'center' }}>
              <button className="btn primary" onClick={deal}>Deal another {Math.min(BATCH, st.remaining)}</button>
              <Link className="btn" to={`/magic/projects/${pid}/swipe`}>Continue in order</Link>
              <Link className="btn ghost" to={`/magic/projects/${pid}`}>Project page</Link>
            </div>
          </div>
        </div>
        <div className="undo-row">
          <button className="undo-bar" onClick={undo} disabled={!canUndo} title="Undo (Z)">
            <svg className="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>
            Undo
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="swipe-page">
      {header}
      {phase === 'swipe' && !shuffle && !words && types.length > 1 && (
        <div className="type-row">
        <div className="type-bar" role="tablist" aria-label="Filter by card type">
          <button className={`type-chip ${!cat ? 'on' : ''}`} onClick={() => setCat(null)}>
            All <span>{st.reviewed}/{st.total}</span>
          </button>
          {types.map((c) => (
            <button key={c} className={`type-chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(cat === c ? null : c)}>
              {c} <span>{st.byType[c].reviewed}/{st.byType[c].total}</span>
            </button>
          ))}
        </div>
        </div>
      )}
      {phase === 'maybe' && (
        <div className="banner">Resolve your maybes: <strong>{st.maybe}</strong> left. Keep or cut each one.</div>
      )}
      <div className="stage">
        {queue.length ? (
          <SwipeDeck ref={deck} cards={queue} allowed={allowed} onDecide={decide} onInfo={setInfo} />
        ) : typeDone ? (
          <div className="empty" style={{ border: 0 }}>
            <h2>{words ? `All cards with “${words.replace(/"/g, '')}” reviewed` : `All ${cat} reviewed`}</h2>
            <p>{st.remaining.toLocaleString()} {words ? 'other cards' : 'cards of other types'} are left this round.</p>
            {words ? <Link className="btn primary" to={`/magic/projects/${pid}/swipe`} replace>Continue with the rest</Link>
              : <button className="btn primary" onClick={() => setCat(null)}>Show all types</button>}
          </div>
        ) : (
          <div className="spinner" />
        )}
      </div>
      {error && <p className="error small" style={{ margin: '4px 0' }}>{error}</p>}
      {/* Reminders of what each swipe direction means. They react to a mouse click
          (for a computer) but not to touch, so a stray thumb cannot decide a card. */}
      <div className="legend">
        {(['cut', 'maybe', 'keep'] as Decision[]).filter((d) => allowed.includes(d)).map((d) => (
          <button key={d} className={`dir ${d}`} tabIndex={-1} onClick={() => deck.current?.swipe(d)} disabled={!queue.length}>
            <span className="arrow">{DECISION_META[d].arrow}</span>{DECISION_META[d].label}
          </button>
        ))}
      </div>
      <div className="undo-row">
        <button className="undo-bar" onClick={undo} disabled={!canUndo} title="Undo (Z)">
          <svg className="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>
          Undo
        </button>
        <button className="info-btn" onClick={() => queue[0] && setInfo(queue[0])} disabled={!queue.length}
          aria-label="Card details" title="Oracle text (I)">
          <svg className="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="6.5" r="0.6" fill="currentColor" /><path d="M12 11v7" /></svg>
        </button>
      </div>
      <div className="kbd-hint">
        <span className="kbd">Enter</span>keep <span className="kbd">Space</span>cut
        {phase === 'swipe' && <> <span className="kbd">↓</span>maybe</>}
        {' '}<span className="kbd">Z</span>undo <span className="kbd">F</span>flip <span className="kbd">I</span>details
      </div>
      {info && <CardModal card={info} pid={pid} onClose={() => setInfo(null)} onNote={(note) => setQueue((q) => q.map((c) => (c.id === info.id ? { ...c, note: note || undefined } : c)))} />}
      {mile > 0 && !celebrate && <div className="mile" key={mile} role="status"><b>{mile}</b><span>today</span></div>}
      {celebrate && (
        <div className="celebrate" role="status" onClick={() => setCelebrate(false)}>
          <div className="celebrate-ring"><span>✓</span></div>
          <strong>Daily goal done</strong>
          <span className="muted">{st.today.goal} cards today. Keep going or call it a day.</span>
        </div>
      )}
    </main>
  );
}
