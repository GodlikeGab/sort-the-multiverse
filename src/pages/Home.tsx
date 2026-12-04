import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatName, type Project } from '../api';
import { useBackupStatus } from '../autosave';
import { SwipeButtons } from '../components/Shared';
import { onProjectsChanged } from '../newcards';
import { when } from './BackupPage';

function ago(iso: string | null) {
  if (!iso) return 'not started';
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  const d = Math.floor(s / 86400);
  return d === 1 ? 'yesterday' : d < 60 ? `${d} days ago` : `${Math.floor(d / 30)} months ago`;
}

function ProjectCard({ p }: { p: Project }) {
  const s = p.state;
  const art = p.art?.image ?? p.commander?.images.artCrop;
  const pct = s && s.total ? (s.reviewed / s.total) * 100 : 0;
  return (
    <article className="project">
      <Link to={`/magic/projects/${p.id}`} className="art" style={art ? { backgroundImage: `url(${art})` } : undefined} aria-label={p.name} />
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
                <strong>{s.reviewed.toLocaleString()}</strong> <span className="muted">of {s.total.toLocaleString()} reviewed</span>
              </span>
              {s.complete && <span className="complete-badge">✓ Deck ready</span>}
            </div>
            <div className="progress" aria-hidden><span style={{ width: `${pct}%`, background: s.complete ? 'var(--keep)' : 'var(--accent)' }} /></div>
          </div>
          <div className="pile-counts">
            <span style={{ color: 'var(--keep)' }}>{s.keep.toLocaleString()} kept</span>
            <span>target {s.target}</span>
            {s.maybe > 0 && <span style={{ color: 'var(--maybe)' }}>{s.maybe} maybe</span>}
            {s.newCount > 0 && <span className="new-pill">{s.newCount} new</span>}
          </div>
        </>}
        <div className="row" style={{ marginTop: 4 }}>
          {s && <SwipeButtons projectId={p.id} s={s} />}
          <Link className="btn" to={`/magic/projects/${p.id}`}>Open</Link>
          <span className="faint small" style={{ marginLeft: 'auto' }}>{ago(p.lastActivityAt)}</span>
        </div>
      </div>
    </article>
  );
}

/** One line that says whether progress is safely backed up, and shouts when it is not. */
export function BackupLine({ projects }: { projects: Project[] }) {
  const st = useBackupStatus();
  const reviewed = projects.reduce((n, p) => n + (p.state?.reviewed ?? 0), 0);
  if (st.cloud && (st.error || st.conflict)) {
    return (
      <div className="reminder bad">
        <span style={{ flex: 1, minWidth: 180 }}>
          <strong>Backup needs attention.</strong>{' '}
          <span className="muted">{st.conflict ? 'GitHub holds a different backup.' : st.error}</span>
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
      {st.busy ? 'Backing up…' : st.pending ? 'Changes will be backed up in a moment' : `Backed up to GitHub ${when(st.lastCloud)}`}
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
        const art = p.art?.image ?? p.commander?.images.artCrop;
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
      <div className="page-head">
        <h1>Projects</h1>
        <span className="spacer" />
        {(projects?.length ?? 0) > 1 && (
          <button className={`btn ${reordering ? 'primary' : ''}`} onClick={() => setReordering((r) => !r)}>{reordering ? 'Done' : 'Reorder'}</button>
        )}
        {!reordering && <Link className="btn primary" to="/magic/new">＋ New project</Link>}
      </div>
      {error && <p className="error">Can't reach the server: {error}</p>}
      {!projects && !error && <div className="spinner" />}
      {projects?.length === 0 && (
        <div className="empty">
          <h2>No projects yet</h2>
          <p>Build a search, then swipe through the results round by round until only your deck is left.</p>
          <Link className="btn primary" to="/magic/new">Create your first project</Link>
        </div>
      )}
      {!!projects?.length && <BackupLine projects={projects} />}
      {reordering && projects && <>
        <p className="small muted" style={{ marginTop: 0 }}>Put your projects in the order you want to work on them. The first one is also shown on the home screen.</p>
        <ReorderList projects={projects} onChange={setProjects} />
      </>}
      {!reordering && !!projects?.length && <div className="projects">{projects.map((p) => <ProjectCard key={p.id} p={p} />)}</div>}
    </main>
  );
}
