import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, projectCardImage, projectThumb, type Project, type RoundInfo, type SortKey } from '../api';
import { ArtPicker } from '../components/ArtPicker';
import { DeckStats, ExportBox, Funnel, KeptStrip, SwipeButtons, Tally } from '../components/Shared';
import { FindCard } from '../components/FindCard';
import { Binder } from '../components/Binder';
import { CardModal } from '../components/CardModal';
import { Turnable } from '../../../shared/Solid';
import { Light, Stack, useBehind } from '../components/Deck';
import { OnTable } from '../components/TableTop';
import { FaceOff } from '../components/FaceOff';
import { Recent } from '../components/Recent';
import { RoundStoryCard } from '../components/RoundStory';
import { DeckPoster } from '../components/DeckPoster';
import { Pace, TypeRings } from '../components/Progress';
import { onProjectsChanged } from '../newcards';
import { Gone } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { when } from '../../../shared/BackupPage';
import { ask, askText, say } from '../../../shared/say';
import { underName } from './Home';

type View = 'now' | 'kept' | 'more';
const VIEWS: [View, string][] = [['now', 'This round'], ['kept', 'Kept cards'], ['more', 'Settings']];
const ORDERS: [SortKey, string][] = [['type', 'Type, then name'], ['name', 'Name'], ['cmc', 'Mana value'], ['color', 'Color'], ['random', 'Random']];

/** What a check for new cards added last: the cards back from the ban list first. */
function Added({ last }: { last: NonNullable<Project['lastAdded']> }) {
  const back = last.unbanned ?? [];
  const names = [...back, ...last.names.filter((n) => !back.includes(n))];
  return (
    <details className="tuck">
      <summary>{last.count} added {when(last.at)}</summary>
      <p className="small mid-line">{names.join(', ')}{last.count > names.length ? ` and ${last.count - names.length} more` : ''}{back.length ? `. Unbanned: ${back.join(', ')}` : ''}</p>
    </details>
  );
}

export default function ProjectPage() {
  const { id } = useParams();
  const pid = id!;
  const navigate = useNavigate();
  const [p, setP] = useState<Project | null>(null);
  const [rounds, setRounds] = useState<RoundInfo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [view, setView] = useState<View>('now');
  const [finding, setFinding] = useState(false);
  const [sheet, setSheet] = useState<'binder' | 'duel' | 'recent' | 'poster' | 'leader' | 'art' | null>(null);
  // The quick menu asks for a card here: ?find=<name>
  const [params, setParams] = useSearchParams();
  const asked = params.get('find');
  const [start, setStart] = useState('');
  useEffect(() => {
    if (!asked) return;
    setView('now'); setStart(asked); setFinding(true);
    setParams({}, { replace: true });
  }, [asked, setParams]);

  const closeSheet = useCallback(() => setSheet(null), []);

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

  const behind = useBehind(p?.status === 'ready' ? p.id : null, p?.state?.keep);

  if (error) return <Gone to="/magic/projects" back="Projects">{error}</Gone>;
  if (!p) return <main className="page"><div className="spinner" /></main>;

  const remove = async () => {
    if (!await ask(`Delete “${p.name}”?`, { yes: 'Delete', body: 'Its cards, decisions, notes and printings go with it. This cannot be undone.', danger: true })) return;
    await api.deleteProject(p.id);
    navigate('/magic/projects', { replace: true });
  };

  const checkNew = () => {
    setChecking(true);
    api.scanNewCards(p.id)
      .then((r) => say(r.added ? `Added ${r.added} new card${r.added === 1 ? '' : 's'}` : 'No new cards'))
      .catch((e) => say((e as Error).message, undefined, { ms: 5000 }))
      .finally(() => { setChecking(false); load(); });
  };
  const rename = async () => {
    const was = p.name;
    const name = await askText('Rename the project', { label: 'Project name', value: was });
    if (!name || name === was) return;
    const to = (n: string) => api.rename(p.id, n).then(setP).catch(() => {});
    await to(name);
    say(`Now called ${name}`, () => to(was));
  };
  const resort = (sort: SortKey) => api.reorder(p.id, sort).then((x) => { setP(x); say('Cards put in the new order'); }).catch((e) => setError(e.message));

  const art = projectCardImage(p);
  const lead = (
    <section className="lead">
      <OnTable colors={p.commander?.colorIdentity} lit={p.state ? (p.state.reviewed / Math.max(1, p.state.total)) * 100 : null}><Turnable className="lead-card" enter={-38} label={p.commander ? `Read ${p.commander.name}` : 'Choose a picture'} onTap={() => setSheet(p.commander ? 'leader' : 'art')}><Stack art={art} behind={behind} n={p.state?.keep} /></Turnable></OnTable>
      <h1>{p.name}</h1>
      <p className="muted">{underName(p)}</p>
      <Crown pic={projectThumb(p) && <img src={projectThumb(p)!} alt="" />} name={p.name} note={p.state?.remaining ? `${p.state.remaining.toLocaleString()} left` : undefined} />
    </section>
  );
  const sheets = <>
    {sheet === 'art' && <ArtPicker project={p} onSaved={setP} onClose={closeSheet} />}
    {sheet === 'leader' && p.commander && <CardModal card={p.commander} image={p.art?.card} onClose={closeSheet}
      actions={<button type="button" className="btn wide-btn" onClick={() => setSheet('art')}>Change the picture</button>} />}
  </>;

  if (p.status !== 'ready') {
    const { fetched, total } = p.load;
    return (
      <main className="page project-page">
        <Light src={art} />
        <Link to="/magic/projects" className="back-link">‹ Projects</Link>
        {lead}
        {p.status === 'loading' ? (
          <section className="round-now">
            <strong className="figure">{fetched.toLocaleString()}</strong>
            <p className="muted">{total ? `of ${total.toLocaleString()} cards fetched from Scryfall` : 'Asking Scryfall for the cards'}</p>
            <div className="progress"><span style={{ width: `${total ? (fetched / total) * 100 : 0}%` }} /></div>
          </section>
        ) : (
          <section className="round-now">
            <h2>The cards could not be fetched</h2>
            <p className="muted">{p.load.error}</p>
            <div className="lead-acts">
              <button type="button" className="btn primary" onClick={() => api.retry(p.id).then(setP).catch((e) => setError(e.message))}>Try again</button>
              <button type="button" className="btn danger" onClick={() => void remove()}>Delete project</button>
            </div>
          </section>
        )}
        {sheets}
      </main>
    );
  }

  const s = p.state!;
  return (
    <main className="page project-page">
      <Light src={art} />
      <Link to="/magic/projects" className="back-link">‹ Projects</Link>
      {lead}

      <div className="seg views" role="group" aria-label="Show">
        {VIEWS.map(([v, t]) => <button key={v} type="button" className={view === v ? 'on' : ''} aria-pressed={view === v} onClick={() => setView(v)}>{t}</button>)}
      </div>

      {view === 'now' && <>
        <SwipeButtons projectId={p.id} s={s} />
        <section className="round-now">
          <strong className="figure">{(s.remaining || s.maybe || s.keep).toLocaleString()}</strong>
          <p className="muted">{s.remaining ? `card${s.remaining === 1 ? '' : 's'} left in round ${s.round}` : s.maybe ? `maybe${s.maybe === 1 ? '' : 's'} to settle in round ${s.round}` : `kept, round ${s.round} is decided`}</p>
          {s.remaining > 0 && <div className="progress" aria-hidden><span style={{ width: `${s.total ? (s.reviewed / s.total) * 100 : 0}%` }} /></div>}
          <Tally projectId={p.id} s={s} />
          {p.load.warning && <p className="notice mid-line">{p.load.warning}</p>}
        </section>
        <div className="quick-tiles acts">
          <button type="button" className="quick-tile" onClick={() => { setStart(''); setFinding(true); }}><i className="ink" data-ico="search" aria-hidden />Find a card</button>
          {s.reviewed > 0 && <button type="button" className="quick-tile" onClick={() => setSheet('recent')}><i className="ink" data-ico="history" aria-hidden />Last decisions</button>}
          <Link className="quick-tile" to={`/magic/projects/${p.id}/rounds/${s.round}`}><i className="ink" data-ico="list" aria-hidden />The lists</Link>
          {s.resolved && s.keep > 0 && <Link className="quick-tile" to={`/magic/projects/${p.id}/printings`}><i className="ink" data-ico="image" aria-hidden />Printings</Link>}
        </div>

        {s.remaining > 0 && Object.keys(s.byType).length > 1 && <><h2 className="sec-head">By card type</h2><TypeRings projectId={p.id} s={s} /></>}
        {s.remaining > 0 && <><h2 className="sec-head">Your pace</h2><Pace s={s} /></>}

        <h2 className="sec-head">New cards</h2>
        <section className="new-cards">
          {s.newCount > 0 && <span className="count-pill soon">{s.newCount} to decide</span>}
          <p className="small muted">Checked {when(p.scannedAt)}</p>
          {p.lastAdded && <Added last={p.lastAdded} />}
          <button type="button" className="btn wide-btn" disabled={checking} onClick={checkNew}>{checking ? 'Checking…' : 'Check now'}</button>
        </section>
      </>}

      {view === 'kept' && <>
        <section className="round-now">
          <strong className="figure">{s.keep.toLocaleString()}</strong>
          <p className="muted">card{s.keep === 1 ? '' : 's'} kept</p>
        </section>
        {s.keep > 0 && <>
          <KeptStrip projectId={p.id} round={s.round} version={`${s.keep}-${s.round}`} onChanged={load} />
          <div className="quick-tiles acts">
            <button type="button" className="quick-tile" onClick={() => setSheet('binder')}><i className="ink" data-ico="binder" aria-hidden />Binder</button>
            {s.keep > 1 && <button type="button" className="quick-tile" onClick={() => setSheet('duel')}><i className="ink" data-ico="versus" aria-hidden />Face-off</button>}
            {s.keep >= 20 && s.keep <= 99 && <Link className="quick-tile" to={`/magic/projects/${p.id}/table`}><i className="ink" data-ico="table" aria-hidden />Playtest</Link>}
            {s.keep <= 120 && <button type="button" className="quick-tile" onClick={() => setSheet('poster')}><i className="ink" data-ico="image" aria-hidden />Poster</button>}
          </div>
          <h2 className="sec-head">By card type</h2>
          <DeckStats projectId={p.id} version={`${s.keep}-${s.round}`} />
        </>}
        <h2 className="sec-head">Round by round</h2>
        <Funnel projectId={p.id} rounds={rounds} />
        {s.resolved && <RoundStoryCard project={p} />}
        <h2 className="sec-head">The decklist</h2>
        <ExportBox projectId={p.id} version={`${s.keep}-${s.round}-${s.complete}`} />
      </>}

      {view === 'more' && <section className="settings">
        <div className="rows">
          <button type="button" className="opt-row" onClick={() => void rename()}><span>Name</span><em>{p.name}</em><i className="go" aria-hidden /></button>
          <button type="button" className="opt-row" onClick={() => setSheet('art')}><span>Picture</span><em>{p.art ? p.art.label.replace(' · ', ', ') : 'The commander'}</em><i className="go" aria-hidden /></button>
          <label className="opt-row"><span>Swipe order</span>
            <select value={p.sort} aria-label="Order of the cards still to decide" onChange={(e) => void resort(e.target.value as SortKey)}>{ORDERS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select><i className="go" aria-hidden /></label>
        </div>
        <details className="fold">
          <summary>The search behind it</summary>
          <div className="fold-body"><code className="query">{p.query}</code>
            <button type="button" className="btn wide-btn" onClick={() => navigate('/magic/new', { state: { from: p } })}>New project from this search</button></div>
        </details>
        <button type="button" className="btn danger ghost" onClick={() => void remove()}>Delete project</button>
      </section>}

      {sheet === 'recent' && <Recent projectId={p.id} onChanged={load} onClose={closeSheet} />}
      {finding && <FindCard key={start} start={start} projectId={p.id} onChanged={load} onClose={() => setFinding(false)} />}
      {sheet === 'binder' && <Binder projectId={p.id} onChanged={load} onClose={closeSheet} />}
      {sheet === 'duel' && <FaceOff projectId={p.id} onChanged={load} onClose={closeSheet} />}
      {sheet === 'poster' && <DeckPoster project={p} onClose={closeSheet} />}
      {sheets}
    </main>
  );
}
