import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, formatName, projectCardImage, projectThumb, type Project } from '../api';
import { needsLook, useBackupStatus } from '../../../shared/autosave';
import { when } from '../../../shared/BackupPage';
import { Crown } from '../../../shared/Crown';
import { Modal } from '../../../shared/Modal';
import { Light, Stack, useBehind } from '../components/Deck';
import { OnTable } from '../components/TableTop';
import { SwipeButtons, Tally } from '../components/Shared';
import { onProjectsChanged } from '../newcards';

/** Under a deck's name: who leads it, or its format when the deck is named after them. */
export const underName = (p: Project) => (p.commander && p.commander.name !== p.name ? p.commander.name : formatName(p.format));

/** One line that says whether progress is safely backed up, and shouts when it is not. */
export function BackupLine({ projects }: { projects: Project[] }) {
  const st = useBackupStatus();
  const reviewed = projects.reduce((n, p) => n + (p.state?.reviewed ?? 0), 0);
  const look = needsLook(st);
  if (look || (!st.cloud && reviewed >= 50)) {
    return (
      <Link className={`slip backup ${look ? 'bad' : ''}`} to="/data">
        <i className="ink" data-ico="cloud" aria-hidden />
        <span>
          <strong>{look ? 'The backup needs a look' : 'Only on this phone'}</strong>
          <span className="small muted">{!look ? 'Turn on the automatic backup, so that losing the phone doesn’t lose your progress.'
            : st.conflict?.shrunk ? 'This phone holds much less than its copy on GitHub.' : st.conflict ? 'GitHub holds a different backup.' : st.error}</span>
        </span>
        <i className="go" aria-hidden />
      </Link>
    );
  }
  if (!st.cloud) return null;
  return (
    <p className="small faint backup-line">
      {st.busy ? 'Backing up…' : st.pending ? (st.soft ? 'Changes are backed up once you are online' : 'Changes are backed up in a moment') : `Backed up ${when(st.lastCloud)}`}
    </p>
  );
}

/** The order of the projects, changed one place at a time and saved with every move. */
function Order({ projects, onChange, onClose }: { projects: Project[]; onChange: (ps: Project[]) => void; onClose: () => void }) {
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= projects.length) return;
    const next = [...projects];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
    void api.setPriorities(next.map((p) => p.id));
  };
  return (
    <Modal narrow onClose={onClose}>
      <div className="order">
        <h2>Order of your projects</h2>
        <p className="small muted mid-line">The first one has the daily goal and stands on Home.</p>
        <div className="rows">
          {projects.map((p, i) => (
            <div key={p.id} className="deck-row">
              {projectThumb(p) ? <img src={projectThumb(p)!} alt="" /> : <span className="thumb-empty" />}
              <span><strong>{p.name}</strong><span className="small muted">{i ? `Number ${i + 1}` : 'First'}</span></span>
              <span className="updown">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${p.name} up`}><i className="chev up" /></button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === projects.length - 1} aria-label={`Move ${p.name} down`}><i className="chev" /></button>
              </span>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

/**
 * The projects as a row of decks to flick through: the one in the middle stands up, its neighbours
 * turn away, and its card lights the page. `--d` is each deck's distance from the middle, in decks.
 */
function Shelf({ projects, at, setAt }: { projects: Project[]; at: number; setAt: (i: number) => void }) {
  const nav = useNavigate();
  const row = useRef<HTMLDivElement>(null);
  const now = useRef(at);
  const lay = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0, near = Infinity;
    [...el.children].forEach((c, i) => {
      const k = c as HTMLElement;
      const d = (k.offsetLeft + k.offsetWidth / 2 - mid) / k.offsetWidth;
      k.style.setProperty('--d', Math.max(-1.6, Math.min(1.6, d)).toFixed(3));
      k.style.setProperty('--a', Math.min(1.6, Math.abs(d)).toFixed(3));
      if (Math.abs(d) < near) { near = Math.abs(d); best = i; }
    });
    if (best !== now.current) { now.current = best; setAt(best); }
  }, [setAt]);
  useLayoutEffect(lay, [lay, projects.length]);
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    let raf = 0;
    const move = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(lay); };
    el.addEventListener('scroll', move, { passive: true });
    window.addEventListener('resize', move);
    return () => { cancelAnimationFrame(raf); el.removeEventListener('scroll', move); window.removeEventListener('resize', move); };
  }, [lay]);
  const go = (i: number) => {
    const el = row.current, k = el?.children[i] as HTMLElement | undefined;
    if (el && k) el.scrollTo({ left: k.offsetLeft + k.offsetWidth / 2 - el.clientWidth / 2, behavior: 'smooth' });
  };
  const lead = projects[at];
  const behind = useBehind(lead?.status === 'ready' ? lead.id : null);
  return (
    <>
      <OnTable colors={lead?.commander?.colorIdentity} lit={lead?.state ? (lead.state.reviewed / Math.max(1, lead.state.total)) * 100 : null}><div className={`shelf-row ${projects.length === 1 ? 'one' : ''}`} ref={row}>
        {projects.map((p, i) => (
          <button key={p.id} type="button" className={`shelf-item ${i === at ? 'on' : ''}`} aria-label={i === at ? `Open ${p.name}` : `Show ${p.name}`} onClick={() => (i === at ? nav(`/magic/projects/${p.id}`) : go(i))}>
            <Stack art={projectCardImage(p)} behind={i === at ? behind : []} />
          </button>
        ))}
      </div></OnTable>
      {projects.length > 1 && <div className="flick-dots">{projects.map((p, i) => <button key={p.id} type="button" className={i === at ? 'on' : ''} aria-label={`Show ${p.name}`} onClick={() => go(i)}><i /></button>)}</div>}
    </>
  );
}

export default function Home() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ordering, setOrdering] = useState(false);
  const [at, setAt] = useState(0);

  useEffect(() => {
    let timer = 0;
    const load = () =>
      api.projects().then((ps) => {
        setProjects(ps);
        if (ps.some((p) => p.status === 'loading')) timer = window.setTimeout(load, 1500);
      }).catch((e) => setError(e.message));
    load();
    const off = onProjectsChanged(() => void load());
    return () => { clearTimeout(timer); off(); };
  }, []);

  if (error) return <main className="page"><div className="empty"><h2>Your projects could not be read</h2><p>{error}</p></div></main>;
  if (!projects) return <main className="page"><div className="spinner" /></main>;
  if (!projects.length) return <main className="page"><div className="empty"><h2>No projects yet</h2><Link className="btn primary" to="/magic/new">New project</Link></div></main>;

  const p = projects[Math.min(at, projects.length - 1)];
  const s = p.state;
  const st = projects.flatMap((x) => (x.state ? [x.state] : []));
  const monday = st[0]?.week[0]?.date ?? '';
  return (
    <main className="page projects-page">
      <Light src={projectCardImage(p)} />
      <Shelf projects={projects} at={at} setAt={setAt} />
      <section className="lead" key={p.id}>
        <h1><Link to={`/magic/projects/${p.id}`}>{p.name}</Link><Crown pic={projectThumb(p) && <img src={projectThumb(p)!} alt="" />} name={p.name} note={s?.remaining ? `${s.remaining.toLocaleString()} left` : undefined} /></h1>
        <p className="muted">{underName(p)}</p>
        {p.status === 'loading' && <p className="small muted">Fetching its cards, {p.load.fetched.toLocaleString()} of {p.load.total ? p.load.total.toLocaleString() : '…'}</p>}
        {p.status === 'error' && <p className="small error">{p.load.error}</p>}
        {s && <>
          <div className="standing">
            <p className="small muted">Round {s.round}, {s.reviewed.toLocaleString()} of {s.total.toLocaleString()} decided{s.newCount > 0 ? `, ${s.newCount} new` : ''}</p>
          </div>
          <Tally projectId={p.id} s={s} />
          <SwipeButtons projectId={p.id} s={s} />
        </>}
      </section>
      <div className="quick-tiles acts">
        <Link className="quick-tile" to="/magic/new"><i className="ink" data-ico="plus" aria-hidden />New project</Link>
        <Link className="quick-tile" to={`/magic/projects/${p.id}`}><i className="ink" data-ico="cards" aria-hidden />Open</Link>
        {projects.length > 1 && <button type="button" className="quick-tile" onClick={() => setOrdering(true)}><i className="ink" data-ico="swap" aria-hidden />Order</button>}
      </div>
      {projects.length > 1 && <>
        <h2 className="sec-head">All projects</h2>
        <div className="stat-tiles">
          <div className="stat-tile"><span className="big">{st.reduce((n, x) => n + x.days.reduce((m, d) => m + (d.date >= monday ? d.n : 0), 0), 0).toLocaleString()}</span><span className="cap">decided this week</span></div>
          <div className="stat-tile"><span className="big">{st.reduce((n, x) => n + x.keep, 0).toLocaleString()}</span><span className="cap">kept</span></div>
          <div className="stat-tile"><span className="big">{st.reduce((n, x) => n + x.remaining, 0).toLocaleString()}</span><span className="cap">left to decide</span></div>
        </div>
      </>}
      <BackupLine projects={projects} />
      {ordering && <Order projects={projects} onChange={(ps) => { setProjects(ps); }} onClose={() => setOrdering(false)} />}
    </main>
  );
}
