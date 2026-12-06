import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api, type Project } from '../api';
import { CAL, fmtDay, fmtWhen, isoDay, todayIso as calToday, upcoming, type CalEvent } from '../calendar/data';
import { cachedEvents, type Game, type GameEvent } from '../games/data';
import type { HealthSettings, Template } from '../health/data';
import { currentPhase, phaseOf, phaseWeek } from '../health/plan';
import { nextSet, type MtgSet } from '../magic/news';
import { BackupLine } from '../pages/Home';
import { canadaTv, myTv, schedule, SPORT_DEFAULTS, TEAMS, withTv, youGet, type Game as Match, type SportSettings, type Team } from '../sports/data';
import { useCollection, useDoc } from './db';
import app from '../../app.config.json';
import { HubLogo, SectionLogo } from './logos';
import { SECTIONS, type Section } from './sections';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Each team's next game (or the one on now), soonest first, with its Canadian channels;
    and the most recent result of any of them. */
function useMatches() {
  const [next, setNext] = useState<{ team: Team; g: Match }[]>([]);
  const [last, setLast] = useState<{ team: Team; g: Match } | null>(null);
  useEffect(() => {
    let alive = true;
    const one = async (t: Team) => {
      const gs = await schedule(t);
      const tv = await canadaTv(t).catch(() => []);
      const g = gs.find((x) => x.state !== 'post');
      const done = gs.filter((x) => x.state === 'post' && x.us.score != null);
      return { next: g ? { team: t, g: withTv(g, tv, t) } : null, last: done.length ? { team: t, g: done[done.length - 1] } : null };
    };
    Promise.all(TEAMS.map((t) => one(t).catch(() => ({ next: null, last: null }))))
      .then((rs) => {
        if (!alive) return;
        setNext(rs.flatMap((r) => (r.next ? [r.next] : [])).sort((a, b) => a.g.date.localeCompare(b.g.date)));
        setLast(rs.flatMap((r) => (r.last ? [r.last] : [])).sort((a, b) => b.g.date.localeCompare(a.g.date))[0] ?? null);
      });
    return () => { alive = false; };
  }, []);
  return { next, last };
}

const fmtSoon = (iso: string, tbd: boolean) => {
  const d = new Date(iso);
  const day = new Date(d); day.setHours(0, 0, 0, 0);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diff = Math.round((day.getTime() - today.getTime()) / 86400_000);
  const when = diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  return tbd ? when : `${when} · ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
};

/** The hub's home screen: one tile per section, each with a status line and a live detail. */
export default function HubHome() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const games = useCollection<Game>('games');
  const health = useCollection<HealthSettings>('healthsettings');
  const templates = useCollection<Template>('templates');
  const calEvents = useCollection<CalEvent>(CAL);
  const { next: matches, last } = useMatches();
  const [set, setSet] = useState<MtgSet | null>(null);
  const [events, setEvents] = useState<GameEvent[]>([]);
  useEffect(() => {
    nextSet().then(setSet).catch(() => {});
    cachedEvents().then(setEvents).catch(() => {});
  }, []);
  const mine = myTv(useDoc<SportSettings>('sportsettings', SPORT_DEFAULTS)[0]);
  useEffect(() => { api.projects().then(setProjects).catch(() => setProjects([])); }, []);

  const active = projects?.find((p) => p.state) ?? null;
  const playing = (games ?? []).filter((g) => g.list === 'playing');
  const hs = health?.find((h) => h.id === 'main');
  const phase = hs ? currentPhase(hs) : null;
  const week = phase ? phaseWeek(phase.start) : null;
  const todayKey = WEEKDAYS[new Date().getDay()];
  const todayPlan = (templates ?? []).filter((t) => t.day === todayKey).sort((a, b) => a.order - b.order)[0];
  // Without a workout today: the next day that has one.
  const nextPlan = todayPlan ? null : (() => {
    const d = new Date().getDay();
    for (let i = 1; i <= 7; i++) {
      const key = WEEKDAYS[(d + i) % 7];
      const t = (templates ?? []).filter((x) => x.day === key).sort((a, b) => a.order - b.order)[0];
      if (t) return { day: key, t };
    }
    return null;
  })();

  const line: Record<Section['id'], string> = {
    magic: (() => {
      if (!projects) return '…';
      if (!active?.state) return projects.length ? `${projects.length} project${projects.length === 1 ? '' : 's'}` : 'No projects yet';
      return active.name;
    })(),
    games: (() => {
      if (!games) return '…';
      if (playing.length === 1) return `Playing ${playing[0].title}`;
      const wish = games.filter((g) => g.list === 'wishlist').length;
      return games.length ? `${playing.length} playing · ${wish} on the wishlist` : 'Library, wishlist and news';
    })(),
    health: phase ? `${phaseOf(phase.kind).label}${week ? ` · week ${week}` : ''}` : hs?.phase || 'Lifts, runs and routine',
    sports: 'Sharks · Bears · Raptors',
    calendar: (() => {
      if (!calEvents) return '…';
      const next = upcoming(calEvents);
      const today = next.filter((e) => e.date <= calToday()).length;
      if (today) return `${today} today`;
      return next.length ? `${next.length} coming up` : 'Say what is coming up';
    })(),
  };

  // The detail under each tile's status line: what is worth a glance today.
  const detail: Partial<Record<Section['id'], ReactNode>> = {};
  if (active?.state) {
    const s = active.state;
    const pct = s.total ? Math.round((s.reviewed / s.total) * 100) : 0;
    detail.magic = (
      <span className="tile-detail">
        <span className="tile-meter"><span style={{ width: `${pct}%` }} /></span>
        <span className={`tile-note ${s.today.done ? 'done' : ''}`}>
          {s.today.done ? '✓ Daily goal done' : `Today ${s.today.n}/${s.today.goal}`}
        </span>
      </span>
    );
  }
  const covers = playing.filter((g) => g.cover).slice(0, 3);
  if (covers.length) {
    detail.games = (
      <span className="tile-detail tile-covers">
        {covers.map((g) => <img key={g.id} src={g.cover!} alt="" loading="lazy" />)}
      </span>
    );
  }
  const nextEv = calEvents ? upcoming(calEvents)[0] : undefined;
  if (nextEv) {
    detail.calendar = (
      <span className="tile-detail">
        <span className="tile-note"><strong>{nextEv.title}</strong> · {fmtDay(nextEv.date < calToday() ? calToday() : nextEv.date)}{nextEv.start ? `, ${fmtWhen(nextEv)}` : ''}</span>
      </span>
    );
  }
  if (todayPlan) detail.health = <span className="tile-detail"><span className="tile-note">Today: {todayPlan.name}</span></span>;
  else if (nextPlan) detail.health = <span className="tile-detail"><span className="tile-note dim">Next: {nextPlan.day} · {nextPlan.t.name}</span></span>;

  // Coming up: each team's next game, the next Magic set, and the next thing arriving in Games
  // (a wishlist release, or a DLC or update of a game you own).
  const todayIso = new Date().toISOString().slice(0, 10);
  const byId = new Map((games ?? []).map((g) => [g.id, g]));
  const gameNext = [
    ...(games ?? []).filter((g) => g.list === 'wishlist' && g.released && g.released >= todayIso)
      .map((g) => ({ key: g.id, date: g.released!, title: g.title, label: 'Release', cover: g.cover, url: null as string | null })),
    ...events.filter((e) => e.date >= todayIso)
      .map((e) => ({ key: e.id, date: e.date, title: e.game, label: e.kind === 'dlc' ? 'DLC' : 'Update', cover: byId.get(e.gameId)?.cover ?? null, url: e.url })),
  ].sort((a, b) => a.date.localeCompare(b.date))[0];
  const fmtDate = (d: string) => fmtSoon(`${d}T12:00:00`, true);
  const setRow = set && (
    <Link key="set" to="/magic/news" className="coming-row">
      {set.icon ? <img className="set-icon" src={set.icon} alt="" loading="lazy" /> : <span className="coming-blank" />}
      <span className="coming-text">
        <strong>{set.name}</strong>
        <span>New set · {fmtDate(set.date)}</span>
      </span>
    </Link>
  );
  const gameRow = gameNext && (() => {
    const body = (
      <>
        {gameNext.cover ? <img className="cover" src={gameNext.cover} alt="" loading="lazy" /> : <span className="coming-blank" />}
        <span className="coming-text">
          <strong>{gameNext.title}</strong>
          <span>{gameNext.label} · {fmtDate(gameNext.date)}</span>
        </span>
      </>
    );
    return gameNext.url
      ? <a key={gameNext.key} href={gameNext.url} target="_blank" rel="noreferrer" className="coming-row">{body}</a>
      : <Link key={gameNext.key} to="/games/calendar" className="coming-row">{body}</Link>;
  })();
  // The Sports tile shows the latest result (the next games are listed under Coming up).
  if (last) {
    const { team, g } = last;
    const res = g.us.winner ? 'w' : g.them.winner ? 'l' : '';
    detail.sports = (
      <span className="tile-detail tile-match">
        {g.them.logo && <img src={g.them.logo} alt="" loading="lazy" />}
        <span className="tile-note">
          <strong>{team.short} <span className={`result ${res}`}>{res === 'w' ? 'W' : res === 'l' ? 'L' : 'T'} {g.us.score}–{g.them.score}</span></strong>
          <span>{g.us.home ? 'vs' : '@'} {g.them.name}</span>
        </span>
      </span>
    );
  }

  // Coming up covers this week only, Monday to Sunday (owner choice): your events, the games, the
  // Magic set and the Games item that fall before the end of Sunday, in date and time order.
  const weekOut = (() => { const d = new Date(); d.setDate(d.getDate() + (7 - d.getDay()) % 7); return isoDay(d); })();
  const weekEnd = new Date(`${weekOut}T23:59:59`).getTime();
  const soon = calEvents ? upcoming(calEvents).filter((e) => e.date <= weekOut) : [];
  const dayAt = (d: string) => new Date(`${d}T00:00`).getTime();
  const weekMatches = matches.filter(({ g }) => Date.parse(g.date) <= weekEnd);
  const weekSet = set && set.date <= weekOut ? set : null;
  const weekGame = gameNext && gameNext.date <= weekOut ? gameNext : null;

  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <main className="page hub-page">
      <header className="hub-banner">
        <HubLogo size={40} />
        <div className="hub-title">
          <h1>{app.name}</h1>
          <span className="hub-date">{today}</span>
        </div>
        <span className="spacer" />
        <Link to="/data" className="btn sm">Data</Link>
        <Link to="/help" className="btn sm help-btn" aria-label="Guide">?</Link>
      </header>
      {!!projects?.length && <BackupLine projects={projects} />}
      <div className="hub-grid">
        {SECTIONS.map((s) => {
          const body = (
            <>
              <span className="tile-icon-wrap"><SectionLogo id={s.id} size={46} className="tile-icon" /></span>
              <span className="tile-title">{s.title}</span>
              <span className="tile-sub">{s.ready ? line[s.id] : 'Coming soon'}</span>
              {s.ready && detail[s.id]}
            </>
          );
          return s.ready ? (
            <Link key={s.id} to={s.path} className="hub-tile">{body}</Link>
          ) : (
            <div key={s.id} className="hub-tile off" aria-disabled="true">{body}</div>
          );
        })}
      </div>

      {(weekMatches.length > 0 || weekSet || weekGame || soon.length > 0) && (
        <section className="coming-up">
          <h2>Coming up</h2>
          <div className="coming-list">
            {[
              ...soon.map((e) => ({
                at: new Date(`${e.date < calToday() ? calToday() : e.date}T${e.start ?? '00:00'}`).getTime(),
                row: (
                  <Link key={e.id} to="/calendar" className="coming-row">
                    <span className="coming-blank cal-mark"><SectionLogo id="calendar" size={30} /></span>
                    <span className="coming-text">
                      <strong>{e.title}</strong>
                      <span>{fmtDay(e.date < calToday() ? calToday() : e.date)} · {fmtWhen(e)}</span>
                    </span>
                  </Link>
                ),
              })),
              ...weekMatches.map(({ team, g }) => {
                const watch = g.channels.filter((c) => youGet(c, mine));
                return {
                  at: Date.parse(g.date),
                  row: (
                    <Link key={team.key} to={`/sports/${team.key}`} className="coming-row">
                      {g.them.logo ? <img src={g.them.logo} alt="" loading="lazy" /> : <span className="coming-blank" />}
                      <span className="coming-text">
                        <strong>{team.short} {g.us.home ? 'vs' : '@'} {g.them.name}</strong>
                        <span>{g.state === 'in' ? `Live · ${g.us.score}–${g.them.score} · ${g.detail}` : fmtSoon(g.date, g.tbd)}</span>
                      </span>
                      {watch.length > 0 && <span className="tv-badge">📺 {watch[0].split(' / ')[0]}</span>}
                    </Link>
                  ),
                };
              }),
              ...(weekSet && setRow ? [{ at: dayAt(weekSet.date), row: setRow }] : []),
              ...(weekGame && gameRow ? [{ at: dayAt(weekGame.date), row: gameRow }] : []),
            ].sort((x, y) => x.at - y.at).map((x) => x.row)}
          </div>
        </section>
      )}
    </main>
  );
}
