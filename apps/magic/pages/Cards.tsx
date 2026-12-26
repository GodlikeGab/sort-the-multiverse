import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Gone, None, Wait } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { useDebounced } from '../../../shared/hooks';
import { say } from '../../../shared/say';
import { api, type Card, type Decision, type Project, type RoundInfo } from '../api';
import { categoryOf } from '../cards';
import { CardModal, CardTile } from '../components/CardModal';
import { ExportButtons, moveCard, MoveButtons, NoProjects } from '../components/Shared';

type List = Decision | 'undecided';
/** The four places a card of a round can be. */
const LISTS: [List, string][] = [['keep', 'Kept'], ['maybe', 'Maybe'], ['cut', 'Cut'], ['undecided', 'Left']];
const NAME = Object.fromEntries(LISTS) as Record<List, string>;
/** Cards fetched at a time; the next ones come as you scroll. */
const STEP = 120;

/** A card with where it stands, as the sheet needs it. */
interface Placed { card: Card; d: Decision | null; here: boolean }

/** The end of what is on the page: when it comes near, the next cards are asked for. */
function End({ onNear }: { onNear: () => void }) {
  const near = useRef(onNear);
  near.current = onNear;
  const mark = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const io = new IntersectionObserver((seen) => { if (seen.some((x) => x.isIntersecting)) near.current(); }, { rootMargin: '900px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={mark}><Wait as="cards" n={3} /></div>;
}

/** One list by card type, A to Z in each. After a move it is read again at the length it had, so the page keeps its place. */
function Wall({ pid, number, list, version, onOpen }: { pid: number | string; number: number; list: List; version: number; onOpen: (p: Placed) => void }) {
  const [cat, setCat] = useState<string | null>(null);
  const [got, setGot] = useState<Awaited<ReturnType<typeof api.roundCards>> | null>(null);
  const long = useRef(STEP), busy = useRef(false);

  useEffect(() => {
    let alive = true;
    api.roundCards(pid, number, list, cat, 0, long.current).then((r) => {
      if (!alive) return;
      // The last card of the type looked at has moved away: back to all of them.
      if (cat && !r.total) setCat(null);
      else setGot(r);
    }).catch(() => {});
    return () => { alive = false; };
  }, [pid, number, list, cat, version]);

  const more = () => {
    if (busy.current || !got) return;
    busy.current = true;
    const from = got.cards.length;
    void api.roundCards(pid, number, list, cat, from, STEP).then((r) => {
      long.current = from + r.cards.length;
      setGot((g) => (g && g.cards.length === from ? { ...r, cards: [...g.cards, ...r.cards] } : g));
    }).catch(() => {}).finally(() => { busy.current = false; });
  };
  const only = (c: string | null) => { long.current = STEP; setCat(c); };

  if (!got) return <Wait as="cards" n={9} />;
  const all = got.types.reduce((n, [, x]) => n + x, 0);
  if (!all) return <None ico="cards">{list === 'keep' ? 'Nothing kept yet this round' : list === 'maybe' ? 'No maybes' : list === 'cut' ? 'Nothing cut yet this round' : 'Every card is decided'}</None>;
  return (
    <>
      {got.types.length > 1 && (
        <div className="type-bar" role="group" aria-label="Only one card type">
          <button type="button" className={`type-chip ${!cat ? 'on' : ''}`} aria-pressed={!cat} onClick={() => only(null)}>All</button>
          {got.types.map(([c, n]) => <button key={c} type="button" className={`type-chip ${cat === c ? 'on' : ''}`} aria-pressed={cat === c} aria-label={`${c}, ${n}`} onClick={() => only(cat === c ? null : c)}>{c}<span>{n.toLocaleString()}</span></button>)}
        </div>
      )}
      <div className="card-wall">
        {got.cards.map((c, i) => {
          const type = categoryOf(c.typeLine);
          return (
            <Fragment key={c.id}>
              {!cat && got.types.length > 1 && (i === 0 || categoryOf(got.cards[i - 1].typeLine) !== type) && <h2 className="group-head">{type}</h2>}
              <CardTile card={c} onClick={() => onOpen({ card: c, d: list === 'undecided' ? null : list, here: true })} />
            </Fragment>
          );
        })}
      </div>
      {got.cards.length < got.total && <End key={got.cards.length} onNear={more} />}
    </>
  );
}

/** Any card of the project by a part of its name, wherever it stands. */
function Found({ pid, q, version, onOpen }: { pid: number | string; q: string; version: number; onOpen: (p: Placed) => void }) {
  const [got, setGot] = useState<Awaited<ReturnType<typeof api.findCards>> | null>(null);
  useEffect(() => {
    let alive = true;
    api.findCards(pid, q).then((r) => alive && setGot(r)).catch(() => {});
    return () => { alive = false; };
  }, [pid, q, version]);
  if (!got) return <Wait as="cards" n={6} />;
  if (!got.total) return <None ico="search">No card of this project has that name</None>;
  return (
    <>
      <div className="card-wall found">
        {got.found.map(({ card, d, round, here }) => (
          <CardTile key={card.id} card={card} badge={here ? NAME[d ?? 'undecided'] : `Cut in round ${round}`} kind={d ?? undefined} onClick={() => onOpen({ card, d, here })} />
        ))}
      </div>
      {got.total > got.found.length && <p className="small muted mid-line">and {(got.total - got.found.length).toLocaleString()} more: type a longer name</p>}
    </>
  );
}

/** The cards of a project by what you decided: four lists of a round, and any card by its name. */
function Cards({ pid, number, tab }: { pid: number | string; number: number; /** On the Kept tab there is nothing to go back to. */ tab?: boolean }) {
  const [params, setParams] = useSearchParams();
  const asked = params.get('list') as List | null;
  const list: List = asked && asked in NAME ? asked : 'keep';
  const [project, setProject] = useState<Project | null>(null);
  const [round, setRound] = useState<RoundInfo | null | 'none'>(null);
  const [version, setVersion] = useState(0);
  const [text, setText] = useState('');
  const [open, setOpen] = useState<Placed | null>(null);
  const [error, setError] = useState<string | null>(null);
  const q = useDebounced(text.trim(), 250);

  useEffect(() => {
    let alive = true;
    Promise.all([api.project(pid), api.round(pid, number)])
      .then(([p, r]) => { if (alive) { setProject(p); setRound(r ?? 'none'); } })
      .catch((e: Error) => alive && setError(e.message));
    return () => { alive = false; };
  }, [pid, number, version]);

  if (error) return <Gone to="/magic/projects" back="Projects" ico="cards">{error}</Gone>;
  if (round === 'none') return <Gone to={`/magic/projects/${pid}`} back="Project" ico="cards">This round isn’t here</Gone>;
  if (!project || !round) return <main className="page"><div className="spinner" /></main>;

  const active = round.status === 'active';
  const count = (l: List) => round[l];
  const finding = q.length > 1;
  const move = (d: Decision) => {
    if (open) void moveCard(pid, open.card, d, () => setVersion((v) => v + 1)).then(() => setOpen(null)).catch((e: Error) => say(e.message));
  };

  return (
    <main className="page cards-page">
      {!tab && <Link to={`/magic/projects/${pid}`} className="back-link">‹ Project</Link>}
      <header className="round-head">
        <h1>{project.name}</h1>
        <p className="small muted">Round {round.number}, {round.pool.toLocaleString()} cards{active ? '' : ` down to ${round.keep.toLocaleString()}`}</p>
        <Crown name={project.name} note={`${NAME[list]} ${count(list).toLocaleString()}`} />
      </header>
      <label className="find-box"><i className="ink" data-ico="search" aria-hidden /><input className="input" type="search" value={text} placeholder="Find a card" aria-label="Find a card of this project by name" autoCorrect="off" enterKeyHint="search" onChange={(e) => setText(e.target.value)} /></label>

      {finding ? <Found pid={pid} q={q} version={version} onOpen={setOpen} /> : <>
        <div className="tabs lists">
          {LISTS.filter(([l]) => l !== 'undecided' || active).map(([l, name]) => (
            <button key={l} type="button" className={`tab ${l} ${list === l ? 'on' : ''}`} aria-pressed={list === l} onClick={() => setParams({ list: l }, { replace: true })}>{name}<span className="count">{count(l).toLocaleString()}</span></button>
          ))}
        </div>
        {active && list === 'keep' && round.keep > 0 && <>
          {project.state?.resolved && <div className="lead-acts"><Link className="btn primary" to={`/magic/projects/${pid}/printings`}>Choose the printings</Link></div>}
          <ExportButtons projectId={pid} version={`${round.keep}-${version}`} quiet={project.state?.resolved} />
        </>}
        <Wall key={`${number}-${list}`} pid={pid} number={number} list={list} version={version} onOpen={setOpen} />
      </>}

      {open && <CardModal card={open.card} pid={pid} onClose={() => setOpen(null)} actions={open.here && active ? <MoveButtons current={open.d} onMove={move} /> : undefined} />}
    </main>
  );
}

/** A round of a project, from its page or from the round's end. */
export function RoundCards() {
  const { id, n } = useParams();
  return <Cards key={`${id}-${n}`} pid={id!} number={Number(n)} />;
}

/** The Kept tab: the same page for the first project, open on what it keeps. */
export function Kept() {
  const [p, setP] = useState<Project | null | 'none'>(null);
  useEffect(() => { api.projects().then((ps) => setP(ps[0] ?? 'none')).catch(() => setP('none')); }, []);
  if (!p) return <main className="page"><div className="spinner" /></main>;
  if (p === 'none') return <NoProjects />;
  if (!p.state) return <Navigate to={`/magic/projects/${p.id}`} replace />;
  return <Cards pid={p.id} number={p.state.round} tab />;
}
