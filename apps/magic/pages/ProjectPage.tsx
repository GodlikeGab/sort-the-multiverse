import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, formatName, projectCardImage, type Project, type RoundInfo, type SortKey } from '../api';
import { ArtPicker } from '../components/ArtPicker';
import { DailyStrip, DeckStats, ExportBox, SwipeButtons } from '../components/Shared';
import { onProjectsChanged } from '../newcards';
import { when } from '../../../shared/BackupPage';

export default function ProjectPage() {
  const { id } = useParams();
  const pid = id!;
  const navigate = useNavigate();
  const [p, setP] = useState<Project | null>(null);
  const [rounds, setRounds] = useState<RoundInfo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkMsg, setCheckMsg] = useState<string | null>(null);
  const [pickingArt, setPickingArt] = useState(false);

  const load = useCallback(() => {
    api.project(pid).then((proj) => {
      setP(proj);
      if (proj.status === 'ready') api.rounds(pid).then(setRounds).catch(() => {});
    }).catch((e) => setError(e.message));
  }, [pid]);

  useEffect(load, [load]);
  useEffect(() => onProjectsChanged(load), [load]);

  // While Scryfall results are downloading, poll for progress.
  useEffect(() => {
    if (p?.status !== 'loading') return;
    const t = setInterval(load, 1000);
    return () => clearInterval(t);
  }, [p?.status, load]);

  if (error) return <main className="page"><p className="error">{error}</p><Link to="/magic">Back to projects</Link></main>;
  if (!p) return <main className="page"><div className="spinner" /></main>;

  const remove = async () => {
    if (!confirm(`Delete “${p.name}” and all its progress? This cannot be undone.`)) return;
    await api.deleteProject(p.id);
    navigate('/magic', { replace: true });
  };

  const checkNew = () => {
    setChecking(true);
    setCheckMsg(null);
    api.scanNewCards(p.id)
      .then((r) => setCheckMsg(r.added ? `Added ${r.added} new card${r.added === 1 ? '' : 's'}.` : 'No new cards.'))
      .catch((e) => setCheckMsg((e as Error).message))
      .finally(() => { setChecking(false); load(); });
  };
  const rename = () => {
    const name = prompt('Project name', p.name)?.trim();
    if (name && name !== p.name) api.updateProject(p.id, { name }).then(setP).catch(() => {});
  };
  const resort = (sort: SortKey) => api.reorder(p.id, sort).then(setP).catch((e) => setError(e.message));

  const head = (
    <div className="page-head">
      <div style={{ minWidth: 0 }}>
        <Link to="/magic" className="back-link">‹ Projects</Link>
        <h1>{p.name} <button className="btn ghost sm" onClick={rename} aria-label="Rename project">✎</button></h1>
        <div className="muted small">
          {formatName(p.format)}{p.commander && <> · Commander: {p.commander.name}</>}
        </div>
      </div>
    </div>
  );

  if (p.status !== 'ready') {
    const pct = p.load.total ? (p.load.fetched / p.load.total) * 100 : 0;
    return (
      <main className="page" style={{ maxWidth: 760 }}>
        {head}
        <div className="panel stack">
          {p.status === 'loading' ? <>
            <h2>Fetching cards from Scryfall…</h2>
            <div className="progress"><span style={{ width: `${pct}%`, background: 'var(--accent)' }} /></div>
            <span className="muted small">
              {p.load.total ? `${p.load.fetched.toLocaleString()} of ${p.load.total.toLocaleString()} cards` : 'Starting…'}
            </span>
          </> : <>
            <h2>Could not load the cards</h2>
            <p className="error">{p.load.error}</p>
            <div className="row">
              <button className="btn primary" onClick={() => api.retry(p.id).then(setP).catch((e) => setError(e.message))}>Retry</button>
              <button className="btn danger" onClick={remove}>Delete project</button>
            </div>
          </>}
          <code className="query wrap">{p.query}</code>
        </div>
      </main>
    );
  }

  const s = p.state!;
  const pct = s.total ? (s.reviewed / s.total) * 100 : 0;
  const projectArt = projectCardImage(p);

  return (
    <main className="page" style={{ maxWidth: 860 }}>
      {head}

      <div className="project-art">
        {projectArt && <img src={projectArt} alt="" />}
        <button className="btn sm" onClick={() => setPickingArt(true)}>Change art</button>
      </div>
      {pickingArt && <ArtPicker project={p} onSaved={setP} onClose={() => setPickingArt(false)} />}

      <div className="panel stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="round-pill">Round {s.round}</span>
        </div>
        <div className="progress"><span style={{ width: `${pct}%`, background: 'var(--accent)' }} /></div>
        <div className="stats">
          <span><strong>{s.reviewed.toLocaleString()}</strong> of {s.total.toLocaleString()} reviewed</span>
          <span style={{ color: 'var(--keep)' }}><strong>{s.keep.toLocaleString()}</strong> kept</span>
          {s.maybe > 0 && <span style={{ color: 'var(--maybe)' }}>{s.maybe} maybe</span>}
        </div>
        {p.load.warning && <div className="notice">{p.load.warning}</div>}
        {p.dailyGoal && <DailyStrip s={s} />}
        <div className="row">
          <SwipeButtons projectId={p.id} s={s} />
          {s.resolved && s.keep > 0 && <Link className="btn" to={`/magic/projects/${p.id}/printings`}>Pick printings</Link>}
          <Link className="btn" to={`/magic/projects/${p.id}/rounds/${s.round}`}>This round's lists</Link>
        </div>
      </div>

      <div className="panel stack" style={{ marginTop: 14 }}>
        <h2>New cards</h2>
        <span className="muted small">
          Whenever you open the app it asks Scryfall for newly revealed cards that match this project's search,
          including previews of sets that are not out yet, and adds them to the current round to review.
          When the Commander ban list changes, cards that were just unbanned are added the same way.
        </span>
        <div className="pile-counts">
          <span>Last checked: {when(p.scannedAt)}</span>
          {s.newCount > 0 && <span className="new-pill">{s.newCount} new to review</span>}
        </div>
        {p.lastAdded && (
          <span className="small">
            <span className="muted">Last added ({when(p.lastAdded.at)}): </span>
            {p.lastAdded.unbanned?.length ? <><span className="ban-tag unbanned">Unbanned</span> {p.lastAdded.unbanned.join(', ')}{p.lastAdded.names.length > p.lastAdded.unbanned.length ? '; ' : ''}</> : null}
            {p.lastAdded.names.filter((n) => !p.lastAdded!.unbanned?.includes(n)).join(', ')}
            {p.lastAdded.count > p.lastAdded.names.length && ` and ${p.lastAdded.count - p.lastAdded.names.length} more`}
          </span>
        )}
        <div className="row">
          <button className="btn sm" disabled={checking} onClick={checkNew}>{checking ? 'Checking…' : 'Check now'}</button>
          {checkMsg && <span className="small muted">{checkMsg}</span>}
        </div>
      </div>

      <div className="panel stack" style={{ marginTop: 14 }}>
        <h2>Kept cards</h2>
        <DeckStats projectId={p.id} version={`${s.keep}-${s.round}`} />
      </div>

      <div className="panel stack" style={{ marginTop: 14 }}>
        <h2>Rounds</h2>
        <div className="rounds">
          {rounds.map((r) => (
            <Link key={r.number} to={`/magic/projects/${p.id}/rounds/${r.number}`} className="round-row">
              <span className="num">Round {r.number}</span>
              <span className="flow-sm">
                {(r.pool - r.hidden).toLocaleString()} <span className="muted">→</span>{' '}
                <span style={{ color: 'var(--keep)' }}>{r.keep.toLocaleString()}</span>
              </span>
              <span className="muted small">cut {r.cut}{r.maybe ? ` · maybe ${r.maybe}` : ''}</span>
              <span className={`small ${r.status === 'active' ? '' : 'faint'}`} style={{ marginLeft: 'auto' }}>
                {r.status === 'active' ? 'in progress' : 'closed'} ›
              </span>
            </Link>
          ))}
        </div>
      </div>

      <div className="panel stack" style={{ marginTop: 14 }}>
        <h2>Decklist export</h2>
        <ExportBox projectId={p.id} version={`${s.keep}-${s.round}-${s.complete}`} />
      </div>

      <div className="panel stack" style={{ marginTop: 14 }}>
        <h2>Saved search</h2>
        <code className="query wrap">{p.query}</code>
        <div className="field">
          <label className="label" htmlFor="p-order">Order of the cards still to review</label>
          <select id="p-order" className="input" value={p.sort} onChange={(e) => resort(e.target.value as SortKey)}>
            <option value="type">Card type, then A–Z</option>
            <option value="name">Name</option>
            <option value="cmc">Mana value</option>
            <option value="color">Color</option>
            <option value="random">Random (reshuffle)</option>
          </select>
          <span className="hint">Takes effect immediately. Cards you already decided stay as they are.</span>
        </div>
        <div className="row">
          <button className="btn sm" onClick={() => navigate('/magic/new', { state: { from: p } })}>New project from this search</button>
          <button className="btn danger sm" onClick={remove}>Delete project</button>
        </div>
      </div>
    </main>
  );
}
