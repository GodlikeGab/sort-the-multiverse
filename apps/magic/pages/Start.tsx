import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CountPill } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { usePull } from '../../../shared/pull';
import { useBanned } from '../bans';
import { api, formatName, projectCardImage, projectThumb, type Project } from '../api';
import { Turnable } from '../../../shared/Solid';
import { Light, Stack, useBehind } from '../components/Deck';
import { OnTable } from '../components/TableTop';
import { Goal, SwipeButtons, Week } from '../components/Shared';
import { onProjectsChanged } from '../newcards';
import { banList, nextSet, sets, type BanState, type MtgSet } from '../news';
import { openGame, standings } from '../play/game';
import { BackupLine, underName } from './Home';

const longDay = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

/**
 * Home (owner request, December 2026: open on a useful page, not straight on a tab): the first
 * project on the table, lit by its own card, with today's goal and its two buttons; the other
 * projects, the next set, the week. Nothing that could sway a decision (no price, no ranks).
 */
export default function Start() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [set, setSet] = useState<MtgSet | null>(null);
  const [bans, setBans] = useState<BanState | null>(null);
  useEffect(() => {
    let timer = 0;
    const load = () => api.projects().then((ps) => {
      setProjects(ps);
      if (ps.some((p) => p.status === 'loading')) timer = window.setTimeout(load, 1500);
    }).catch(() => setProjects([]));
    load();
    const off = onProjectsChanged(() => void load());
    nextSet().then(setSet).catch(() => {});
    banList().then(setBans).catch(() => {});
    return () => { clearTimeout(timer); off(); };
  }, []);
  usePull(useCallback(async () => {
    await sets(true).then(nextSet).then(setSet).catch(() => {});
    await banList(true).then(setBans).catch(() => {});
    setProjects(await api.projects());
  }, []));
  const { held } = useBanned(bans);
  const [game] = useState(openGame);
  const top = projects?.[0];
  const behind = useBehind(top?.status === 'ready' ? top.id : null);
  const nav = useNavigate();
  if (!projects) return <main className="page"><div className="spinner" /></main>;
  const rest = projects.slice(1);
  const s = top?.state;
  const art = top ? projectCardImage(top) : null;
  const change = bans?.changes[0];
  return (
    <main className="page home-page">
      <Light src={art} />
      {game && (
        <Link className="slip gold" to="/magic/play/game">
          <i className="ink" data-ico="crown" aria-hidden />
          <span><strong>A game is on</strong><span className="small muted">{standings(game).map((x, i) => `${game.seats[i].name} ${x.out ? 'out' : x.life}`).join(', ')}</span></span>
          <i className="go" aria-hidden />
        </Link>
      )}
      {held?.slice(0, 3).map((h) => (
        <Link key={`${h.project}-${h.cardId}`} className="slip bad" to="/magic/news">
          <i className="ink" data-ico="ban" aria-hidden />
          <span><strong>{h.name} is banned</strong><span className="small muted">You keep it in {h.projectName}</span></span>
          <i className="go" aria-hidden />
        </Link>
      ))}

      {!top ? (
        <section className="lead first">
          <OnTable><span className="lead-card"><Stack art={null} /></span></OnTable>
          <h1>Start sorting a deck</h1>
          <p className="muted">Choose a commander, then go through every card it can play, one swipe at a time.</p>
          <div className="lead-acts"><Link className="btn primary" to="/magic/new">New project</Link></div>
        </section>
      ) : (
        <section className="lead">
          <OnTable colors={top.commander?.colorIdentity} lit={s ? (s.today.n / Math.max(1, s.today.goal)) * 100 : null} done={s?.today.done}><Turnable className="lead-card" enter={-38} label={`Open ${top.name}`} onTap={() => nav(`/magic/projects/${top.id}`)}><Stack art={art} behind={behind} n={top.state?.keep} /></Turnable></OnTable>
          <h1>{top.name}</h1>
          <p className="muted">{underName(top)}</p>
          {top.status === 'loading' && <p className="small muted">Fetching its cards, {top.load.fetched.toLocaleString()} of {top.load.total ? top.load.total.toLocaleString() : '…'}</p>}
          {s && <><Goal s={s} /><SwipeButtons projectId={top.id} s={s} /></>}
          <Crown pic={projectThumb(top) && <img src={projectThumb(top)!} alt="" />} name={top.name} note={s ? `${s.today.n.toLocaleString()} today` : undefined} />
        </section>
      )}

      {rest.length > 0 && <>
        <div className="row home-sec"><h2 className="sec-head">Other projects</h2><Link className="link-btn" to="/magic/projects">All projects</Link></div>
        <div className="rows">
          {rest.slice(0, 4).map((p) => (
            <Link key={p.id} className="deck-row" to={`/magic/projects/${p.id}`}>
              {projectThumb(p) ? <img src={projectThumb(p)!} alt="" loading="lazy" /> : <span className="thumb-empty" />}
              <span><strong>{p.name}</strong><span className="small muted">{p.state ? `Round ${p.state.round}, ${p.state.keep.toLocaleString()} of ${p.state.total.toLocaleString()} kept` : formatName(p.format)}</span></span>
              <i className="go" aria-hidden />
            </Link>
          ))}
        </div>
      </>}

      {(set || change) && <>
        <div className="row home-sec"><h2 className="sec-head">{set ? 'Next set' : 'Magic news'}</h2><Link className="link-btn" to="/magic/news">News</Link></div>
        {set && (
          <Link className="next-set" to={`/magic/sets/${set.code}`}>
            {set.icon && <img src={set.icon} alt="" />}
            <strong>{set.name}</strong>
            <span className="muted">{longDay(set.date)}{set.cards ? `, ${set.cards} card${set.cards === 1 ? '' : 's'} revealed` : ''}</span>
            <CountPill date={set.date} />
          </Link>
        )}
        {change && (
          <Link className="slip" to="/magic/news">
            <i className="ink" data-ico="shield" aria-hidden />
            <span><strong>The ban list changed</strong><span className="small muted">{[change.unbanned.length ? `Unbanned: ${change.unbanned.join(', ')}` : '', change.banned.length ? `Banned: ${change.banned.join(', ')}` : ''].filter(Boolean).join('. ')}</span></span>
            <i className="go" aria-hidden />
          </Link>
        )}
      </>}

      {s && <><h2 className="sec-head">This week</h2><Week s={s} /></>}
      {projects.length > 0 && <BackupLine projects={projects} />}
    </main>
  );
}
