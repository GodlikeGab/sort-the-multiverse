import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, formatName, projectCardImage, type Project, type RoundInfo, type SortKey } from '../api';
import { ArtPicker } from '../components/ArtPicker';
import { DailyStrip, DeckStats, ExportBox, Funnel, KeptStrip, SwipeButtons } from '../components/Shared';
import { FindCard } from '../components/FindCard';
import { Binder } from '../components/Binder';
import { FaceOff } from '../components/FaceOff';
import { Recent } from '../components/Recent';
import { RoundStoryCard } from '../components/RoundStory';
import { TestHand } from '../components/TestHand';
import { Pace, TypeRings } from '../components/Progress';
import { onProjectsChanged } from '../newcards';
import { when } from '../../../shared/BackupPage';

type View = 'now' | 'kept' | 'more';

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
  const [view, setView] = useState<View>('now');
  const [finding, setFinding] = useState(false);
  const [hand, setHand] = useState(false);
  const [sheet, setSheet] = useState<'binder' | 'duel' | 'recent' | null>(null);
  // The quick menu asks for a card here: ?find=<name>
  const [params, setParams] = useSearchParams();
  const asked = params.get('find');
  const [start, setStart] = useState('');
  useEffect(() => {
    if (!asked) return;
    setView('now'); setStart(asked); setFinding(true);
    setParams({}, { replace: true });
  }, [asked, setParams]);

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

  if (error) return <main className="page"><p className="error">{error}</p><Link to="/magic/projects">Back to projects</Link></main>;
  if (!p) return <main className="page"><div className="spinner" /></main>;

  const remove = async () => {
    if (!confirm(`Delete “${p.name}” and all its progress? This cannot be undone.`)) return;
    await api.deleteProject(p.id);
    navigate('/magic/projects', { replace: true });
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
        <Link to="/magic/projects" className="back-link">‹ Projects</Link>
        <h1 className="named">{p.name} <button className="btn ghost sm" onClick={rename} aria-label="Rename project">✎</button></h1>
        <div className="muted small">
          {formatName(p.format)}{p.commander && <> · {p.commander.name}</>}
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

      <div className="deck-hero project-hero">
        {projectArt && <span className="deck-light" style={{ backgroundImage: `url("${projectArt}")` }} aria-hidden />}
        {projectArt && <button type="button" className="deck-card" aria-label="Change art" onClick={() => setPickingArt(true)}><i /><i /><img src={projectArt} alt="" /></button>}
        <button className="btn ghost sm" onClick={() => setPickingArt(true)}>Change art</button>
      </div>
      {pickingArt && <ArtPicker project={p} onSaved={setP} onClose={() => setPickingArt(false)} />}

      <div className="seg wide project-views" role="group" aria-label="Show">
        {([['now', 'This round'], ['kept', 'Kept cards'], ['more', 'Settings']] as [View, string][]).map(([v, t]) =>
          <button key={v} type="button" className={view === v ? 'on' : ''} aria-pressed={view === v} onClick={() => setView(v)}>{t}</button>)}
      </div>

      {view === 'now' && <>
      <div className="panel stack">
        <div className="project-now">
          <span className="label">Round {s.round}</span>
          <strong>{s.remaining.toLocaleString()}</strong>
          <span className="small muted">{s.remaining ? 'cards left to decide' : s.maybe ? 'left; the maybes come next' : 'left: this round is decided'}</span>
        </div>
        <div className="progress"><span style={{ width: `${pct}%`, background: 'var(--accent)' }} /></div>
        <div className="project-tally">
          <span style={{ color: 'var(--keep)' }}><b>{s.keep.toLocaleString()}</b>kept</span>
          <span style={{ color: 'var(--maybe)' }}><b>{s.maybe.toLocaleString()}</b>maybe</span>
          <span style={{ color: 'var(--cut)' }}><b>{s.cut.toLocaleString()}</b>cut</span>
        </div>
        {p.load.warning && <div className="notice">{p.load.warning}</div>}
        {p.dailyGoal && <DailyStrip s={s} />}
        <div className="project-acts">
          <SwipeButtons projectId={p.id} s={s} />
          {s.resolved && s.keep > 0 && <Link className="btn" to={`/magic/projects/${p.id}/printings`}>Pick printings</Link>}
          <Link className="btn" to={`/magic/projects/${p.id}/rounds/${s.round}`}>This round's lists</Link>
          <button type="button" className="btn" onClick={() => { setStart(''); setFinding(true); }}>Find a card</button>
          {s.reviewed > 0 && <button type="button" className="btn" onClick={() => setSheet('recent')}>Last decisions</button>}
        </div>
      </div>
      {sheet === 'recent' && <Recent projectId={p.id} onChanged={load} onClose={() => setSheet(null)} />}
      {finding && <FindCard key={start} start={start} projectId={p.id} onChanged={load} onClose={() => setFinding(false)} />}

      {s.remaining > 0 && Object.keys(s.byType).length > 1 && (
        <div className="panel stack" style={{ marginTop: 14 }}>
          <h2>By card type</h2>
          <TypeRings projectId={p.id} s={s} />
        </div>
      )}
      {s.remaining > 0 && (
        <div className="panel stack" style={{ marginTop: 14 }}>
          <h2>Your pace</h2>
          <Pace s={s} />
        </div>
      )}

      <div className="panel stack" style={{ marginTop: 14 }}>
        <h2>New cards</h2>
        {s.newCount > 0 && <div className="mid-line"><span className="new-pill">{s.newCount} to review</span></div>}
        {p.lastAdded && (
          <span className="small">
            <span className="muted">Last added ({when(p.lastAdded.at)}): </span>
            {p.lastAdded.unbanned?.length ? <><span className="ban-tag unbanned">Unbanned</span> {p.lastAdded.unbanned.join(', ')}{p.lastAdded.names.length > p.lastAdded.unbanned.length ? '; ' : ''}</> : null}
            {p.lastAdded.names.filter((n) => !p.lastAdded!.unbanned?.includes(n)).join(', ')}
            {p.lastAdded.count > p.lastAdded.names.length && ` and ${p.lastAdded.count - p.lastAdded.names.length} more`}
          </span>
        )}
        <div className="check-now">
          <span className="small muted">{checkMsg ?? `Checked ${when(p.scannedAt)}`}</span>
          <button className="btn wide-btn" disabled={checking} onClick={checkNew}>{checking ? 'Checking…' : 'Check now'}</button>
        </div>
      </div>

      </>}

      {view === 'kept' && <>
      <div className="panel stack">
        <KeptStrip projectId={p.id} round={s.round} version={`${s.keep}-${s.round}`} />
        <DeckStats projectId={p.id} version={`${s.keep}-${s.round}`} />
        {s.keep > 0 && <div className="kept-acts">
          <button type="button" className="btn" onClick={() => setSheet('binder')}>Binder</button>
          {s.keep > 1 && <button type="button" className="btn" onClick={() => setSheet('duel')}>Face-off</button>}
          {s.keep >= 20 && s.keep <= 99 && <button type="button" className="btn" onClick={() => setHand(true)}>Test hands</button>}
        </div>}
      </div>
      {s.resolved && <div style={{ marginTop: 14 }}><RoundStoryCard project={p} /></div>}
      {sheet === 'binder' && <Binder projectId={p.id} onChanged={load} onClose={() => setSheet(null)} />}
      {sheet === 'duel' && <FaceOff projectId={p.id} onChanged={load} onClose={() => setSheet(null)} />}
      {hand && <TestHand projectId={p.id} onClose={() => setHand(false)} />}
      <div className="panel stack" style={{ marginTop: 14 }}>
        <h2>Rounds</h2>
        <Funnel projectId={p.id} rounds={rounds} />
      </div>

      <div className="panel stack" style={{ marginTop: 14 }}>
        <h2>Decklist export</h2>
        <ExportBox projectId={p.id} version={`${s.keep}-${s.round}-${s.complete}`} />
      </div>
      </>}

      {view === 'more' && (
        <div className="panel stack project-settings">
          <h2>Search</h2>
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
        </div>
          <button className="btn wide-btn" onClick={() => navigate('/magic/new', { state: { from: p } })}>New project from this search</button>
          <button className="btn danger wide-btn" onClick={remove}>Delete project</button>
        </div>
      )}
    </main>
  );
}
