import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Gone } from '../../../shared/bits';
import { when } from '../../../shared/BackupPage';
import { Crown } from '../../../shared/Crown';
import { ask, askText, say } from '../../../shared/say';
import { api, marksOf, projectCardImage, projectThumb, underName, type Decision, type Project, type RoundInfo, type SortKey } from '../api';
import { partTo, type Part } from '../collection';
import { ArtPicker } from '../components/ArtPicker';
import { CardModal } from '../components/CardModal';
import { Light, Stack, useBehind } from '../components/Deck';
import { Disc, Ways } from '../components/Disc';
import { doorTo } from '../components/Door';
import { sparkle } from '../components/Forged';
import { LandPlan } from '../components/LandPlan';
import { Rounds, useList, type Placed } from '../components/Rounds';
import { moveCard, MoveButtons } from '../components/Shared';
import { OnTable } from '../components/TableTop';
import { Themes, ThemeSheet } from '../components/Themes';
import { Title } from '../components/Title';
import { Turn } from '../components/Turn';
import { onProjectsChanged } from '../newcards';
import { wakeKeyboard } from '../keyboard';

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

/** What is kept so far as a list, before the deck is finished. */
function ListRow({ p, n }: { p: Project; n: number }) {
  const list = useList(p.id, n);
  return <button type="button" className="opt-row" disabled={!list.data?.text} onClick={list.share}><span>Export</span><em>{list.data ? `${list.data.count} cards so far` : ''}</em><i className="go" aria-hidden /></button>;
}

/** A finished deck that can be played has no disc left for copying its list: it stands here. */
function CopyRow({ p, version }: { p: Project; version: unknown }) {
  const list = useList(p.id, version);
  return <button type="button" className="opt-row" disabled={!list.data?.text} onClick={() => void list.copy()}><span>The list</span><em>{list.copied ? 'Copied' : 'Copy'}</em><i className="go" aria-hidden /></button>;
}

/** One project from its first round to its hundred cards: the way on, every round with its kept and cut cards, the finished deck with its lands, the new cards found for it, its settings. */
export default function ProjectPage() {
  const { id } = useParams();
  const pid = id!;
  const navigate = useNavigate();
  const part = (useLocation().state as { back?: Part } | null)?.back; // come from the collection
  const [p, setP] = useState<Project | null>(null);
  const [rounds, setRounds] = useState<RoundInfo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [sheet, setSheet] = useState<'leader' | 'art' | 'lands' | 'themes' | null>(null);
  const [open, setOpen] = useState<Placed | null>(null);
  const [version, setVersion] = useState(0); // a card moved to another list
  const [landed, setLanded] = useState(0); // the basic lands of the finished deck were changed
  const [params, setParams] = useSearchParams();
  const closeSheet = useCallback(() => setSheet(null), []);

  const load = useCallback(() => {
    setVersion((v) => v + 1);
    api.project(pid).then((proj) => {
      setP(proj);
      if (proj.status === 'ready') api.rounds(pid).then(setRounds).catch(() => {});
    }).catch((e) => setError(e.message));
  }, [pid]);

  useEffect(load, [load]);
  useEffect(() => onProjectsChanged(load), [load]);

  // Watched until its last card is here, a new project is struck: there is something to work on now.
  const fetching = useRef(false);
  useEffect(() => {
    if (p?.status === 'ready' && fetching.current) sparkle();
    if (p) fetching.current = p.status === 'loading';
  }, [p?.status]);

  // While Scryfall results are downloading, poll for progress.
  useEffect(() => {
    if (p?.status !== 'loading') return;
    const t = setInterval(load, 1000);
    return () => clearInterval(t);
  }, [p?.status, load]);

  const behind = useBehind(p?.status === 'ready' ? p.id : null, p?.state?.keep);

  if (error) return <Gone to="/magic/projects" back="Projects" ico="cards">{error}</Gone>;
  if (!p) return <main className="page"><div className="spinner" /></main>;

  const remove = async () => {
    if (!await ask(`Delete “${p.name}”?`, { yes: 'Delete', body: 'Its cards, decisions and printings go with it. This cannot be undone.', danger: true })) return;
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
  const resort = (sort: SortKey) => api.reorder(p.id, sort).then((x) => { setP(x); say('Cards put in the new order'); }).catch((e) => say(e.message));

  const move = (d: Decision) => {
    if (open) void moveCard(pid, open.card, d, load).then(() => setOpen(null)).catch((e: Error) => say(e.message));
  };
  const again = async () => {
    const s = p.state!;
    if (!await ask(`Start temper ${s.round + 1}?`, { yes: 'Start', body: `You go through the ${s.keep.toLocaleString()} kept cards once more. Temper ${s.round} stays as it is.` })) return;
    await api.nextRound(p.id).then(() => navigate(`/magic/projects/${p.id}/swipe`)).catch((e: Error) => say(e.message));
  };

  const art = projectCardImage(p);
  const lead = (
    <section className="lead">
      <OnTable colors={p.commander?.colorIdentity} lit={marksOf(p)}><Turn className="lead-card" enter={-38} label={p.commander ? `Read ${p.commander.name}` : 'Choose a picture'} onTap={() => setSheet(p.commander ? 'leader' : 'art')}><Stack art={art} behind={behind} n={p.state?.keep} /></Turn></OnTable>
      <Title of={p.name}>{p.name}</Title>
      {p.commander?.name !== p.name && <p className="muted">{underName(p)}</p>}
      <Themes tags={p.tags} onOpen={() => setSheet('themes')} />
      <Crown pic={projectThumb(p) && <img src={projectThumb(p)!} alt="" />} name={p.name} note={p.state?.remaining ? `${p.state.remaining.toLocaleString()} left` : undefined} />
    </section>
  );
  const sheets = <>
    {sheet === 'art' && <ArtPicker title="The project’s picture" commander={p.commander} art={p.art} onPick={(a) => void api.setArt(p.id, a).then(setP).catch((e: Error) => say(e.message))} onClose={closeSheet} />}
    {sheet === 'leader' && p.commander && <CardModal card={p.commander} image={p.art?.card} onClose={closeSheet} />}
    {sheet === 'themes' && <ThemeSheet tags={p.tags} leaders={p.commander ? [p.commander] : []} save={(t) => api.setTags(p.id, t).then(setP)} onClose={closeSheet} />}
    {sheet === 'lands' && <LandPlan p={p} onSaved={setP} onClose={closeSheet} />}
    {open && <CardModal card={open.card} pid={pid} onClose={() => setOpen(null)} actions={open.here ? <MoveButtons current={open.d} onMove={move} /> : undefined} />}
  </>;

  if (p.status !== 'ready') {
    const { fetched, total } = p.load;
    return (
      <main className="page project-page unready">
        <Light src={art} colors={p.commander?.colorIdentity} />
        <Link to={part ? partTo(part) : '/magic/projects'} className="back-link">‹ {part ? 'Collection' : 'Projects'}</Link>
        {lead}
        {p.status === 'loading' ? (
          <section className="round-now">
            <strong className="figure">{fetched.toLocaleString()}</strong>
            <p className="muted">{total ? `of ${total.toLocaleString()} cards fetched from Scryfall` : 'Asking Scryfall for the cards'}</p>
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
  const finished = s.complete && !s.remaining;
  const lists = `/magic/projects/${p.id}/rounds/${s.round}`;
  return (
    <main className="page project-page">
      <Light src={art} colors={p.commander?.colorIdentity} />
      <Link to={part ? partTo(part) : '/magic/projects'} className="back-link">‹ {part ? 'Collection' : 'Projects'}</Link>
      {lead}
      {!finished && <Ways p={p} third={<Disc to={`${lists}?find=1`} onClick={wakeKeyboard} ico="search" name="Find" say="Find a card" />} />}
      <Rounds p={p} rounds={rounds} pick={params.get('round')} setPick={(v) => setParams({ round: v }, { replace: true })} version={version} onOpen={setOpen} onLands={() => setSheet('lands')} onLanded={() => setLanded((n) => n + 1)}
        again={finished && s.keep > 1 ? (
          <div className="lead-acts two">
            <button type="button" className="btn" onClick={() => void again()}><i className="ink" data-ico="play" aria-hidden />Temper {s.round + 1}</button>
            <Link className="btn" to={`${lists}?find=1`} onClick={wakeKeyboard}><i className="ink" data-ico="search" aria-hidden />Find a card</Link>
          </div>
        ) : undefined} />
      {p.load.warning && <p className="notice mid-line">{p.load.warning}</p>}

      <h2 className="sec-head">New cards</h2>
      <section className="new-cards">
        {s.newCount > 0 && <span className="count-pill soon">{s.newCount} to decide</span>}
        <p className="small muted">Checked {when(p.scannedAt)}</p>
        {p.lastAdded && <Added last={p.lastAdded} />}
        <button type="button" className="btn wide-btn" disabled={checking} onClick={checkNew}>{checking ? 'Checking…' : 'Check now'}</button>
      </section>

      <h2 className="sec-head">Settings</h2>
      <section className="settings">
        <div className="rows">
          <button type="button" className="opt-row" onClick={() => void rename()}><span>Name</span><em>{p.name}</em><i className="go" aria-hidden /></button>
          <button type="button" className="opt-row" onClick={() => setSheet('art')}><span>Picture</span><em>{p.art ? p.art.label.replace(' · ', ', ') : 'The commander'}</em><i className="go" aria-hidden /></button>
          <label className="opt-row"><span>Swipe order</span>
            <select value={p.sort} aria-label="Order of the cards still to decide" onChange={(e) => void resort(e.target.value as SortKey)}>{ORDERS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select><i className="go" aria-hidden /></label>
          {!finished && s.keep > 0 && <ListRow p={p} n={s.keep} />}
          {finished && p.commander && doorTo('') && <CopyRow p={p} version={`${version} ${landed}`} />}
        </div>
        <details className="fold">
          <summary>The search behind it</summary>
          <div className="fold-body"><code className="query">{p.query}</code>
            <button type="button" className="btn wide-btn" onClick={() => navigate('/magic/new', { state: { from: p } })}>New project from this search</button></div>
        </details>
        <button type="button" className="btn danger ghost" onClick={() => void remove()}>Delete project</button>
      </section>
      {sheets}
    </main>
  );
}
