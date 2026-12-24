import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CountPill } from '../../../shared/bits';
import { api, formatName, projectCardImage, projectThumb, type Project } from '../api';
import { DailyStrip, SwipeButtons } from '../components/Shared';
import { onProjectsChanged } from '../newcards';
import { banList, nextSet, type BanState, type MtgSet } from '../news';
import { BackupLine, Totals } from './Home';

const fmtDay = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

/** Today's decisions as a ring that closes at the goal. */
function GoalRing({ n, goal, done }: { n: number; goal: number; done: boolean }) {
  const f = Math.min(1, n / Math.max(1, goal));
  return (
    <div className={`goal-ring goal-line ${done ? 'met' : ''}`} role="img" aria-label={`${n} of ${goal} decided today`}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r="43" className="ring-track" />
        <circle cx="50" cy="50" r="43" className="ring-fill" pathLength={100} strokeDasharray={`${f * 100} 100`} style={f ? undefined : { opacity: 0 }} />
      </svg>
      <span className="ring-text"><strong>{n}</strong><span>of {goal}</span></span>
    </div>
  );
}

/**
 * Home (owner request, December 2026: open on a useful page, not straight on a tab): the top
 * project's daily goal with its buttons, the other projects in one line each, the next set and
 * the latest Commander ban-list change. Nothing that could sway a decision (no price, no ranks).
 */
export default function Start() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [set, setSet] = useState<MtgSet | null>(null);
  const [bans, setBans] = useState<BanState | null>(null);
  useEffect(() => {
    let timer = 0;
    const load = () => api.projects().then((ps) => {
      setProjects(ps);
      if (ps.some((p) => p.status === 'loading')) timer = window.setTimeout(load, 1500);
    }).catch(() => setProjects([]));
    load();
    const off = onProjectsChanged(() => void load());
    nextSet().then(setSet).catch(() => {});
    banList().then(setBans).catch(() => {});
    return () => { clearTimeout(timer); off(); };
  }, []);
  const d = new Date();
  if (!projects) return <main className="page"><div className="spinner" /></main>;
  const [top, ...rest] = projects;
  const s = top?.state;
  const change = bans?.changes[0];
  return (
    <main className="page home-page">
      <header className="home-hello">
        <span className="home-date">{d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
        <h1>{d.getHours() < 12 ? 'Good morning' : d.getHours() < 18 ? 'Good afternoon' : 'Good evening'}</h1>
      </header>

      {!top ? (
        <Link className="panel home-hero" to="/magic/new">
          <span className="label">No projects yet</span>
          <strong className="home-hero-title">Start sorting a deck</strong>
          <span className="btn primary">＋ New project</span>
        </Link>
      ) : (
        <article className="panel home-hero magic-hero">
          <div className="magic-hero-top">
            {projectCardImage(top) && <Link to={`/magic/projects/${top.id}`} className="magic-hero-art" aria-label={top.name}><img src={projectCardImage(top)!} alt="" /></Link>}
            <div className="magic-hero-body">
              <span className="label">{s?.today.done ? '✓ Daily goal done' : 'Today'}</span>
              <Link to={`/magic/projects/${top.id}`} className="home-hero-title">{top.name}</Link>
              <span className="small muted">{formatName(top.format)}{top.commander && <> · {top.commander.name}</>}</span>
              {top.status === 'loading' && <span className="small muted">Fetching cards from Scryfall… {top.load.fetched}/{top.load.total || '?'}</span>}
            </div>
          </div>
          {s && <>
            <div className="goal-row">
              <GoalRing n={s.today.n} goal={s.today.goal} done={s.today.done} />
              <div className="goal-side">
                <DailyStrip s={s} />
                <span className="muted small">{s.reviewed.toLocaleString()} of {s.total.toLocaleString()} reviewed</span>
              </div>
            </div>
            <div className="magic-hero-actions"><SwipeButtons projectId={top.id} s={s} /></div>
          </>}
        </article>
      )}

      {rest.length > 0 && <>
        <div className="row home-sec"><h2 className="sec-head">Other projects</h2><Link className="link-btn small" to="/magic/projects">All ›</Link></div>
        <div className="home-rows">
          {rest.slice(0, 4).map((p) => (
            <Link key={p.id} className="panel home-row" to={`/magic/projects/${p.id}`}>
              {projectThumb(p) ? <img src={projectThumb(p)!} alt="" loading="lazy" /> : <span className="home-thumb" />}
              <span className="grow"><strong>{p.name}</strong>
                <span className="small muted">{p.state ? `Round ${p.state.round} · ${p.state.reviewed.toLocaleString()} of ${p.state.total.toLocaleString()} · ${p.state.keep.toLocaleString()} kept` : formatName(p.format)}</span></span>
            </Link>
          ))}
        </div>
      </>}

      {(set || change) && <>
        <div className="row home-sec"><h2 className="sec-head">Magic news</h2><Link className="link-btn small" to="/magic/news">News ›</Link></div>
        <div className="home-rows">
          {set && (
            <Link className="panel home-row" to="/magic/news">
              {set.icon ? <img className="set-icon" src={set.icon} alt="" style={{ objectFit: 'contain', background: 'none' }} /> : <span className="home-thumb" />}
              <span className="grow"><strong>{set.name}</strong><span className="small muted">Next set · {fmtDay(set.date)}{set.cards ? ` · ${set.cards} cards revealed` : ''}</span></span>
              <CountPill date={set.date} />
            </Link>
          )}
          {change && (
            <Link className="panel home-row" to="/magic/news">
              <span className="home-thumb ban-mark">⚖</span>
              <span className="grow"><strong>Ban list · {fmtDay(change.date)}</strong>
                <span className="small muted">{[change.unbanned.length ? `Unbanned: ${change.unbanned.join(', ')}` : '', change.banned.length ? `Banned: ${change.banned.join(', ')}` : ''].filter(Boolean).join(' · ')}</span></span>
            </Link>
          )}
        </div>
      </>}

      {projects.length > 0 && <div style={{ marginTop: 14 }}><BackupLine projects={projects} /></div>}
      {projects.length > 0 && <Totals projects={projects} />}
    </main>
  );
}
