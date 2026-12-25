import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatName, projectCardImage, projectThumb, type Project } from '../api';
import { needsLook, useBackupStatus } from '../../../shared/autosave';
import { Flick } from '../../../shared/Flick';
import { DailyStrip, SwipeButtons } from '../components/Shared';
import { onProjectsChanged } from '../newcards';
import { when } from '../../../shared/BackupPage';

function ago(iso: string | null) {
  if (!iso) return '';
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  const d = Math.floor(s / 86400);
  return d === 1 ? 'yesterday' : d < 60 ? `${d} days ago` : `${Math.floor(d / 30)} months ago`;
}

function ProjectCard({ p }: { p: Project }) {
  const s = p.state;
  const art = projectCardImage(p);
  const pct = s && s.total ? (s.reviewed / s.total) * 100 : 0;
  return (
    <article className="project">
      <Link to={`/magic/projects/${p.id}`} className={`art ${art ? '' : 'no-art'}`} aria-label={p.name}>{art && <img src={art} alt="" loading="lazy" />}</Link>
      <div className="body">
        <div>
          <Link to={`/magic/projects/${p.id}`} className="title">{p.name}</Link>
          <div className="muted small">
            {formatName(p.format)}{p.commander && <> · {p.commander.name}</>}
          </div>
        </div>
        {p.status === 'loading' && <div className="muted small">Fetching cards from Scryfall… {p.load.fetched}/{p.load.total || '?'}</div>}
        {p.status === 'error' && <div className="error small">{p.load.error}</div>}
        {s && <>
          <div>
            <div className="row small" style={{ justifyContent: 'space-between', marginBottom: 5 }}>
              <span>
                <span className="round-pill">Round {s.round}</span>{' '}
                <strong>{s.reviewed.toLocaleString()}</strong> <span className="muted">of {s.total.toLocaleString()}</span>
              </span>
              <span className="pile-counts" style={{ margin: 0 }}>
                <span style={{ color: 'var(--keep)' }}>{s.keep.toLocaleString()} kept</span>
                {s.maybe > 0 && <span style={{ color: 'var(--maybe)' }}>{s.maybe} maybe</span>}
                {s.newCount > 0 && <span className="new-pill">{s.newCount} new</span>}
              </span>
            </div>
            <div className="progress" aria-hidden><span style={{ width: `${pct}%`, background: 'var(--accent)' }} /></div>
          </div>
          {p.dailyGoal && <DailyStrip s={s} />}
        </>}
        {s && <div className="project-acts even"><SwipeButtons projectId={p.id} s={s} /></div>}
        {p.lastActivityAt && <span className="faint small">Last decision {ago(p.lastActivityAt)}</span>}
      </div>
    </article>
  );
}

/** One line that says whether progress is safely backed up, and shouts when it is not. */
export function BackupLine({ projects }: { projects: Project[] }) {
  const st = useBackupStatus();
  const reviewed = projects.reduce((n, p) => n + (p.state?.reviewed ?? 0), 0);
  if (needsLook(st)) {
    return (
      <div className="reminder bad">
        <span style={{ flex: 1, minWidth: 180 }}>
          <strong>Backup needs attention.</strong>{' '}
          <span className="muted">{st.conflict?.shrunk ? 'This phone holds much less than its copy on GitHub.' : st.conflict ? 'GitHub holds a different backup.' : st.error}</span>
        </span>
        <Link className="btn sm primary" to="/data">Fix</Link>
      </div>
    );
  }
  if (!st.cloud && reviewed >= 50) {
    return (
      <div className="reminder">
        <span style={{ flex: 1, minWidth: 180 }}>
          <strong>Your progress exists only on this phone.</strong>{' '}
          <span className="muted">Turn on automatic backup so a lost or reset phone cannot erase it.</span>
        </span>
        <Link className="btn sm primary" to="/data">Set up</Link>
      </div>
    );
  }
  if (!st.cloud) return null;
  return (
    <p className="backup-line">
      <span className="dot" style={{ background: 'var(--keep)' }} />
      {st.busy ? 'Backing up…' : st.pending ? (st.soft ? 'Changes will be backed up when you are online' : 'Changes will be backed up in a moment') : `Backed up to GitHub ${when(st.lastCloud)}`}
    </p>
  );
}

/** Priority order: move projects up and down; saved on every move. */
function ReorderList({ projects, onChange }: { projects: Project[]; onChange: (ps: Project[]) => void }) {
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= projects.length) return;
    const next = [...projects];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
    void api.setPriorities(next.map((p) => p.id));
  };
  return (
    <div className="reorder-list">
      {projects.map((p, i) => {
        const art = projectThumb(p);
        return (
          <div key={p.id} className="reorder-row">
            <span className="rank">{i + 1}</span>
            {art ? <img src={art} alt="" /> : <span className="thumb-empty" />}
            <span className="reorder-name">{p.name}</span>
            <button className="btn sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${p.name} up`}>↑</button>
            <button className="btn sm" onClick={() => move(i, 1)} disabled={i === projects.length - 1} aria-label={`Move ${p.name} down`}>↓</button>
          </div>
        );
      })}
    </div>
  );
}

/** All projects at a glance: decisions today, cards kept, days the daily goal was met this week. */
export function Totals({ projects }: { projects: Project[] }) {
  const st = projects.map((p) => p.state).filter((x): x is NonNullable<Project['state']> => !!x);
  const top = projects.find((p) => p.dailyGoal)?.state;
  const tiles: [string, string][] = [
    [st.reduce((n, s) => n + s.today.n, 0).toLocaleString(), 'decided today'],
    [st.reduce((n, s) => n + s.keep, 0).toLocaleString(), 'cards kept'],
    [top ? `${top.week.filter((w) => w.done).length}/7` : '–', 'goal days'],
  ];
  return (
    <div className="big-tiles" style={{ marginTop: 16 }}>
      {tiles.map(([v, cap]) => <div key={cap} className="big-tile"><span className="big">{v}</span><span className="cap">{cap}</span></div>)}
    </div>
  );
}

export default function Home() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);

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

  return (
    <main className="page">
      {error && <p className="error">Your projects could not be read: {error}</p>}
      {!projects && !error && <div className="spinner" />}
      {projects?.length === 0 && (
        <div className="empty">
          <h2>No projects yet</h2>
          <Link className="btn primary" to="/magic/new">Create your first project</Link>
        </div>
      )}
      {reordering && projects && <>
        <ReorderList projects={projects} onChange={setProjects} />
      </>}
      {!reordering && !!projects?.length && (projects.length > 1
        ? <div className="deck-flick"><Flick label="Project">{projects.map((p) => <ProjectCard key={p.id} p={p} />)}</Flick></div>
        : <div className="projects"><ProjectCard p={projects[0]} /></div>)}
      {(projects?.length ?? 0) > 0 && (
        <div className="row pair projects-acts">
          {!reordering && <Link className="btn" to="/magic/new">＋ New project</Link>}
          {projects!.length > 1 && <button className={`btn ${reordering ? 'primary' : ''}`} onClick={() => setReordering((r) => !r)}>{reordering ? 'Done' : 'Reorder'}</button>}
        </div>
      )}
      {!!projects?.length && <BackupLine projects={projects} />}
      {!reordering && !!projects?.length && <Totals projects={projects} />}
    </main>
  );
}
