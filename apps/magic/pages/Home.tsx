import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, marksOf, projectCardImage, projectThumb, underName, type Project } from '../api';
import { needsLook, useBackupStatus } from '../../../shared/autosave';
import { when } from '../../../shared/BackupPage';
import { Empty } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { Modal } from '../../../shared/Modal';
import { say } from '../../../shared/say';
import { Light, useBehind } from '../components/Deck';
import { Embers } from '../components/Embers';
import { Shelf } from '../components/Shelf';
import { Tools, WAYS } from '../components/Offers';
import { inForge } from '../collection';
import { faceOf, standing, type Opened } from '../decks';
import { Disc, RowStone, Ways } from '../components/Disc';
import { NoProjects, Tally } from '../components/Shared';
import { Title } from '../components/Title';
import { onProjectsChanged } from '../newcards';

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
    api.setPriorities(next.map((p) => p.id)).catch((e: Error) => say(e.message));
  };
  return (
    <Modal narrow onClose={onClose}>
      <div className="order">
        <h2>Order of your projects</h2>
        <p className="small muted mid-line">The first one has the daily goal and stands on Home.</p>
        <div className="rows">
          {projects.map((p, i) => (
            <div key={p.id} className="deck-row">
              <RowStone p={p} />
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

/** The project the table stood at last: coming back to Projects finds it there again. */
let stood: number | string | null = null;

export default function Home() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [forged, setForged] = useState<Opened[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ordering, setOrdering] = useState(false);
  const [id, setId] = useState(stood);
  const words = useRef<HTMLElement>(null);
  const nav = useNavigate();
  // The projects first, in your order, then the decks begun with another tool.
  const all = [...(projects ?? []).map((x) => x.id as number | string), ...forged.map((x) => x.deck.id)];
  const at = Math.max(0, all.findIndex((x) => x === id));
  const lead = projects?.[at];
  const behind = useBehind(lead?.status === 'ready' ? lead.id : null);

  useEffect(() => {
    let timer = 0;
    const load = () =>
      Promise.all([api.projects(), inForge()]).then(([ps, own]) => {
        setProjects(ps);
        setForged(own);
        if (ps.some((p) => p.status === 'loading')) timer = window.setTimeout(load, 1500);
      }).catch((e) => setError(e.message));
    load();
    const off = onProjectsChanged(() => void load());
    return () => { clearTimeout(timer); off(); };
  }, []);

  if (error) return <main className="page"><Empty ico="cards" title="Your projects could not be read" text={error} /></main>;
  if (!projects) return <main className="page"><div className="spinner" /></main>;
  if (!all.length) return <NoProjects />;

  const p = projects[at] as Project | undefined, x = p ? undefined : forged[at - projects.length];
  const s = p?.state, deck = x?.deck;
  return (
    <main className="page projects-page">
      <Light src={p ? projectCardImage(p) : faceOf(x!)} colors={p ? p.commander?.colorIdentity : x!.colors} />
      <Embers />
      <Shelf at={at} setAt={(i) => { stood = all[i]; setId(stood); }} behind={behind} words={words} onOpen={() => nav(p ? `/magic/projects/${p.id}` : `/magic/projects/deck/${deck!.id}`)}
        decks={[...projects.map((x) => ({ id: x.id, name: x.name, art: projectCardImage(x), n: x.state?.keep, colors: x.commander?.colorIdentity, lit: marksOf(x) })), ...forged.map((x) => ({ id: x.deck.id, name: x.deck.name, art: faceOf(x), n: x.count, colors: x.colors, lit: Math.min(100, x.count) }))]} />
      <section className="lead" ref={words}>
        {deck ? <Fragment key={deck.id}>
          <Title of={deck.name}><Link to={`/magic/projects/deck/${deck.id}`}>{deck.name}</Link><Crown pic={faceOf(x!) && <img src={faceOf(x!)!} alt="" />} name={deck.name} note={String(x!.count)} /></Title>
          <p className="muted about">{deck.tags?.length ? deck.tags.join(', ') : WAYS[deck.forge!].name}</p>
          <Tools x={x!} />
          <p className="small muted standing">{standing(x!.count, x!.size)}</p>
        </Fragment> : p && <Fragment key={p.id}>
          <Title of={p.name}><Link to={`/magic/projects/${p.id}`}>{p.name}</Link><Crown pic={projectThumb(p) && <img src={projectThumb(p)!} alt="" />} name={p.name} note={s?.remaining ? `${s.remaining.toLocaleString()} left` : undefined} /></Title>
          <p className="muted about">{p.tags.length ? p.tags.join(', ') : underName(p)}</p>
          {p.status === 'loading' && <p className="small muted">Fetching its cards, {p.load.fetched.toLocaleString()} of {p.load.total ? p.load.total.toLocaleString() : '…'}</p>}
          {p.status === 'error' && <p className="small error">{p.load.error}</p>}
          {s && <>
            <Ways p={p} third={<Disc to={`/magic/projects/${p.id}`} ico="list" name="Tempers" say={`The tempers of ${p.name}`} />} />
            <p className="small muted standing">Temper {s.round}, {s.reviewed.toLocaleString()} of {s.total.toLocaleString()} decided{s.newCount > 0 ? `, ${s.newCount} new` : ''}</p>
            <Tally projectId={p.id} s={s} />
          </>}
        </Fragment>}
      </section>
      <div className="lead-acts two shelf-acts">
        <Link className="btn" to="/magic/new"><i className="ink" data-ico="plus" aria-hidden />New project</Link>
        {projects.length > 1 && <button type="button" className="btn" onClick={() => setOrdering(true)}><i className="ink" data-ico="swap" aria-hidden />Order</button>}
      </div>
      <BackupLine projects={projects} />
      {ordering && <Order projects={projects} onChange={(ps) => { setProjects(ps); }} onClose={() => setOrdering(false)} />}
    </main>
  );
}
