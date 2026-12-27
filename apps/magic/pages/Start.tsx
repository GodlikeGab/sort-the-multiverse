import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Crown } from '../../../shared/Crown';
import { usePull } from '../../../shared/pull';
import { api, formatName, marksOf, projectCardImage, projectThumb, underName, type Project } from '../api';
import { useBanned } from '../bans';
import { Light, Stack, useBehind } from '../components/Deck';
import { Disc, RowStone, Ways } from '../components/Disc';
import { Goal, NoProjects, Week } from '../components/Shared';
import { Marks, OnTable } from '../components/TableTop';
import { Turn } from '../components/Turn';
import { onProjectsChanged } from '../newcards';
import { banList, type BanState } from '../news';
import { inForge } from '../collection';
import { faceOf, standing, type Opened } from '../decks';
import Home, { BackupLine } from './Home';

/**
 * Home (owner request, December 2026: open on a useful page, not straight on a tab): the first
 * project on the table, lit by its own card, with today's goal and its two buttons, then the week
 * and the other projects. Nothing that could sway a decision (no price, no ranks).
 */
export default function Start() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [forged, setForged] = useState<Opened[]>([]);
  const [bans, setBans] = useState<BanState | null>(null);
  useEffect(() => {
    let timer = 0;
    const load = () => Promise.all([api.projects(), inForge()]).then(([ps, own]) => {
      setForged(own);
      setProjects(ps);
      if (ps.some((p) => p.status === 'loading')) timer = window.setTimeout(load, 1500);
    }).catch(() => setProjects([]));
    load();
    const off = onProjectsChanged(() => void load());
    banList().then(setBans).catch(() => {});
    return () => { clearTimeout(timer); off(); };
  }, []);
  usePull(useCallback(async () => {
    await banList(true).then(setBans).catch(() => {});
    setProjects(await api.projects());
  }, []));
  const { held } = useBanned(bans);
  const top = projects?.[0];
  const behind = useBehind(top?.status === 'ready' ? top.id : null);
  const nav = useNavigate();
  if (!projects) return <main className="page"><div className="spinner" /></main>;
  if (!top) return forged.length ? <Home /> : <NoProjects />;
  const rest = projects.slice(1);
  const s = top.state;
  const art = projectCardImage(top);
  return (
    <main className="page home-page">
      <Light src={art} colors={top.commander?.colorIdentity} />
      {held?.slice(0, 3).map((h) => (
        <Link key={`${h.project}-${h.cardId}`} className="slip bad" to="/magic/news">
          <i className="ink" data-ico="ban" aria-hidden />
          <span><strong>{h.name} is banned</strong><span className="small muted">You keep it in {h.projectName}</span></span>
          <i className="go" aria-hidden />
        </Link>
      ))}

      <section className="lead">
        <OnTable colors={top.commander?.colorIdentity} lit={s ? (s.today.n / Math.max(1, s.today.goal)) * 100 : marksOf(top)} done={s?.today.done}><Turn className="lead-card" enter={-38} label={`Open ${top.name}`} onTap={() => nav(`/magic/projects/${top.id}`)}><Stack art={art} behind={behind} n={s?.keep} /></Turn></OnTable>
        <h1>{top.name}</h1>
        {!s && <p className="muted">{underName(top)}</p>}
        {top.status === 'loading' && <p className="small muted">Fetching its cards, {top.load.fetched.toLocaleString()} of {top.load.total ? top.load.total.toLocaleString() : '…'}</p>}
        {top.status === 'error' && <><p className="small error">{top.load.error}</p><div className="lead-acts"><Link className="btn primary" to={`/magic/projects/${top.id}`}>Try again</Link></div></>}
        {s && <><Goal s={s} /><Ways p={top} third={<Disc to={`/magic/projects/${top.id}`} ico="list" name="Tempers" say={`The tempers of ${top.name}`} />} /></>}
        <Crown pic={projectThumb(top) && <img src={projectThumb(top)!} alt="" />} name={top.name} note={s ? `${s.today.n.toLocaleString()} today` : undefined} />
      </section>

      {s && <><h2 className="sec-head">This week</h2><Week s={s} /></>}

      {rest.length + forged.length > 0 && <>
        <h2 className="sec-head"><Link to="/magic/projects">Other projects</Link></h2>
        <div className="rows">
          {rest.slice(0, 4).map((p) => (
            <Link key={p.id} className="deck-row" to={`/magic/projects/${p.id}`}>
              <RowStone p={p} />
              <span><strong>{p.name}</strong><span className="small muted">{p.state ? `Temper ${p.state.round}, ${p.state.keep.toLocaleString()} of ${p.state.total.toLocaleString()} kept` : formatName(p.format)}</span></span>
              <i className="go" aria-hidden />
            </Link>
          ))}
          {forged.slice(0, 4).map((x) => (
            <Link key={x.deck.id} className="deck-row" to={`/magic/projects/deck/${x.deck.id}`}>
              <span className="row-stone" aria-hidden><Marks p={x.count / x.size} n={40} thick={10} />{faceOf(x) ? <img src={faceOf(x)!} alt="" loading="lazy" /> : <span className="thumb-empty" />}</span>
              <span><strong>{x.deck.name}</strong><span className="small muted">{standing(x.count, x.size)}</span></span>
              <i className="go" aria-hidden />
            </Link>
          ))}
        </div>
      </>}
      <BackupLine projects={projects} />
    </main>
  );
}
