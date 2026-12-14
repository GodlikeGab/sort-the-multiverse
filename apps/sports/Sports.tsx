import { createContext, useContext, useEffect, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDoc } from '../../shared/db';
import {
  CA_CHANNELS, canadaTv, myTv, leagueNews, LEAGUES, liveGame, RDS_PRIME, schedule, SPORT_DEFAULTS, withTv, youGet, teamId, teamInfo, teamNews, TEAMS,
  type Game, type SportSettings, type Story, type Team, type TeamInfo,
} from './data';

const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const fmtDay = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

function Logo({ src, size = 28 }: { src: string | null; size?: number }) {
  return src ? <img className="team-logo" src={src} alt="" style={{ width: size, height: size }} loading="lazy" /> : <span className="team-logo" style={{ width: size, height: size }} />;
}

/** The channels you get; a game shows a TV badge only for those. */
const MyChannels = createContext<string[]>([]);
function useMyChannels() { return myTv(useDoc<SportSettings>('sportsettings', SPORT_DEFAULTS)[0]); }

/** One game as a line: opponent, result or start time, and where you can watch it (only channels you get). */
function GameLine({ g }: { g: Game }) {
  const vs = g.us.home ? 'vs' : '@';
  const mine = useContext(MyChannels);
  const watch = g.state !== 'post' ? g.channels.filter((c) => youGet(c, mine)) : [];
  const result = g.state === 'post' && g.us.score != null
    ? <span className={`result ${g.us.winner ? 'w' : g.them.winner ? 'l' : ''}`}>{g.us.winner ? 'W' : g.them.winner ? 'L' : 'T'} {g.us.score}–{g.them.score}</span>
    : g.state === 'in'
      ? <span className="result live">{g.us.score}–{g.them.score} · {g.detail}</span>
      : <span className="muted small">{g.tbd ? `${fmtDay(g.date)} · time TBD` : fmtWhen(g.date)}</span>;
  return (
    <div className="game-line">
      <span className="small muted vs">{vs}</span>
      <Logo src={g.them.logo} size={22} />
      <span className="opp">{g.them.name}</span>
      {result}
      {watch.length > 0 && <span className="tv-row"><span className="tv-badge">📺 {watch.map((c) => (c === RDS_PRIME ? `${c} (prime time, usually)` : c)).join(' · ')}</span></span>}
    </div>
  );
}

function useTeam(team: Team) {
  const [info, setInfo] = useState<TeamInfo | null>(null);
  const [raw, setGames] = useState<Game[] | null>(null);
  const [tv, setTv] = useState<Awaited<ReturnType<typeof canadaTv>>>([]);
  const [live, setLive] = useState<Game | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    teamInfo(team).then((i) => alive && setInfo(i)).catch(() => {});
    schedule(team).then((g) => alive && setGames(g)).catch((e) => alive && setError(e.message));
    canadaTv(team).then((s) => alive && setTv(s)).catch(() => {});
    const poll = () => liveGame(team).then((g) => alive && setLive(g?.state === 'in' ? g : null)).catch(() => {});
    void poll();
    // While a game is on and the app is open, the score refreshes every minute.
    const t = window.setInterval(() => { if (document.visibilityState === 'visible') void liveGame(team, true).then((g) => alive && setLive(g?.state === 'in' ? g : null)).catch(() => {}); }, 60_000);
    return () => { alive = false; window.clearInterval(t); };
  }, [team]);
  const games = raw ? raw.map((g) => withTv(g, tv, team)) : null;
  const done = (games ?? []).filter((g) => g.state === 'post');
  const upcoming = (games ?? []).filter((g) => g.state !== 'post');
  return { info, games, live, last: done[done.length - 1] ?? null, next: upcoming[0] ?? null, done, upcoming, error };
}

function TeamCard({ team }: { team: Team }) {
  const { info, live, last, next, error } = useTeam(team);
  return (
    <Link to={`/sports/${team.key}`} className="panel team-card" style={info?.color ? ({ '--team': info.color } as CSSProperties) : undefined}>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <Logo src={info?.logo ?? null} size={40} />
        <div style={{ minWidth: 0 }}>
          <strong>{team.name}</strong>
          <div className="small muted">{[info?.record, info?.standing].filter(Boolean).join(' · ') || team.league.toUpperCase()}</div>
        </div>
      </div>
      {live && <div className="live-box"><span className="live-dot" />Live · {live.us.abbr} {live.us.score} – {live.them.score} {live.them.abbr} · {live.detail}</div>}
      {!live && last && <div><span className="label">Last</span><GameLine g={last} /></div>}
      {!live && next && <div><span className="label">Next</span><GameLine g={next} /></div>}
      {error && !last && !next && <span className="small error">{error}</span>}
    </Link>
  );
}

/** Pick the channels and services you get, from every one ESPN lists for the three teams' games. */
function ChannelPicker() {
  const [s, save] = useDoc<SportSettings>('sportsettings', SPORT_DEFAULTS);
  const [all, setAll] = useState<string[] | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let alive = true;
    Promise.all(TEAMS.map((t) => canadaTv(t).catch(() => [])))
      .then((lists) => alive && setAll([...new Set(lists.flat().flatMap((s) => s.ch))]));
    return () => { alive = false; };
  }, []);
  const tv = myTv(s);
  const toggle = (c: string) => save({ tv: tv.includes(c) ? tv.filter((x) => x !== c) : [...tv, c], tvV: 2 });
  // The usual Canadian channels first, in a set order, then any other one a listing names.
  const extra = [...new Set([...(all ?? []), ...tv])].filter((c) => !CA_CHANNELS.includes(c)).sort((a, b) => a.localeCompare(b));
  const shown = [...CA_CHANNELS, ...extra];
  return (
    <section className="panel stack" style={{ marginTop: 14, gap: 10 }}>
      <button type="button" className="channel-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <strong>Your TV channels</strong>
        <span className="small muted">{tv.length ? `${tv.length} chosen` : 'none chosen'} {open ? '▴' : '▾'}</span>
      </button>
      {!open && <p className="small muted" style={{ margin: 0 }}>{tv.length ? tv.join(' · ') : 'Pick the channels you get: games on them show 📺 and the channel, other games show nothing.'}</p>}
      {open && <>
        <p className="small muted" style={{ margin: 0 }}>
          Tap the ones you get. Canadian listings: the NHL's own schedule for the Sharks (national and regional channels, such as RDS for games against the Canadiens), nba.com for the Raptors (it says TSN or Sportsnet, not which Sportsnet channel). No source lists Canadian channels for NFL games, so Bears prime-time games (7 PM Eastern or later) show RDS / RDS 2, where they usually are, and other Bears games show none.
        </p>
        {!all && <div className="spinner" />}
        <div className="row" style={{ gap: 6 }}>
          {shown.map((c) => <button key={c} type="button" className={`chip ${tv.includes(c) ? 'on' : ''}`} onClick={() => toggle(c)}>{c}</button>)}
        </div>
      </>}
    </section>
  );
}

export function SportsHome() {
  const mine = useMyChannels();
  return (
    <MyChannels.Provider value={mine}>
      <main className="page" style={{ maxWidth: 760 }}>
        <div className="page-head"><h1>Teams</h1></div>
        <div className="stack">{TEAMS.map((t) => <TeamCard key={t.key} team={t} />)}</div>
        <ChannelPicker />
      </main>
    </MyChannels.Provider>
  );
}

function StoryList({ stories }: { stories: Story[] | null }) {
  if (!stories) return <div className="spinner" />;
  if (!stories.length) return <p className="muted small">Nothing right now.</p>;
  return (
    <div className="news-list">
      {stories.map((s, i) => (
        <a key={s.id} className={`news-item with-pic ${i === 0 && s.image ? 'hero' : ''}`} href={s.url} target="_blank" rel="noreferrer">
          {s.image ? <img className="news-pic" src={s.image} alt="" loading="lazy" /> : <span className="news-pic blank" />}
          <span className="news-text">
            <span className="news-title">{s.headline}</span>
            {s.description && <span className="small muted">{s.description}</span>}
            <span className="small faint">{s.date ? fmtDay(s.date) : ''}</span>
          </span>
        </a>
      ))}
    </div>
  );
}

export function SportsTeam() {
  const mine = useMyChannels();
  const { key } = useParams();
  const team = TEAMS.find((t) => t.key === key) ?? TEAMS[0];
  const { info, live, done, upcoming, error } = useTeam(team);
  const [news, setNews] = useState<Story[] | null>(null);
  const [tab, setTab] = useState<'schedule' | 'results' | 'news'>('schedule');
  useEffect(() => {
    let alive = true;
    teamId(team).then((id) => teamNews(team, id)).then((s) => alive && setNews(s)).catch(() => alive && setNews([]));
    return () => { alive = false; };
  }, [team]);

  // Upcoming games grouped by month: the season calendar.
  const months = new Map<string, Game[]>();
  for (const g of upcoming) {
    const k = new Date(g.date).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    months.set(k, [...(months.get(k) ?? []), g]);
  }
  return (
    <MyChannels.Provider value={mine}>
    <main className="page" style={{ maxWidth: 760 }}>
      <Link to="/sports" className="back-link">‹ Teams</Link>
      <div className="row" style={{ flexWrap: 'nowrap', marginBottom: 12 }}>
        <Logo src={info?.logo ?? null} size={48} />
        <div>
          <h1>{team.name}</h1>
          <div className="small muted">{[info?.record, info?.standing].filter(Boolean).join(' · ')}</div>
        </div>
      </div>
      {live && <div className="live-box big"><span className="live-dot" />{live.us.abbr} {live.us.score} – {live.them.score} {live.them.abbr} · {live.detail}</div>}
      <div className="seg" style={{ margin: '6px 0 14px' }}>
        <button className={tab === 'schedule' ? 'on' : ''} onClick={() => setTab('schedule')}>Schedule</button>
        <button className={tab === 'results' ? 'on' : ''} onClick={() => setTab('results')}>Results</button>
        <button className={tab === 'news' ? 'on' : ''} onClick={() => setTab('news')}>News</button>
      </div>
      {error && <p className="error small">{error}</p>}
      {tab === 'schedule' && <>
        {upcoming.length === 0 && <p className="muted small">No upcoming games listed.</p>}
        {[...months.entries()].map(([m, gs]) => (
          <section key={m} className="cal-month">
            <h2>{m}</h2>
            {gs.map((g) => <div key={g.id} className="sched-row"><span className="cal-day">{new Date(g.date).getDate()}</span><GameLine g={g} /></div>)}
          </section>
        ))}
      </>}
      {tab === 'results' && (
        <div className="stack" style={{ gap: 0 }}>
          {done.length === 0 && <p className="muted small">No games played yet this season.</p>}
          {[...done].reverse().map((g) => (
            <div key={g.id} className="sched-row"><span className="small muted res-date">{fmtDay(g.date)}</span><GameLine g={g} /></div>
          ))}
        </div>
      )}
      {tab === 'news' && <StoryList stories={news} />}
    </main>
    </MyChannels.Provider>
  );
}

export function SportsNews() {
  const [league, setLeague] = useState(LEAGUES[0]);
  const [stories, setStories] = useState<Story[] | null>(null);
  useEffect(() => {
    let alive = true;
    setStories(null);
    leagueNews(league.sport, league.league).then((s) => alive && setStories(s)).catch(() => alive && setStories([]));
    return () => { alive = false; };
  }, [league]);
  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>League news</h1></div>
      <div className="seg" style={{ marginBottom: 6 }}>
        {LEAGUES.map((l) => <button key={l.league} className={league.league === l.league ? 'on' : ''} onClick={() => setLeague(l)}>{l.label}</button>)}
      </div>
      <p className="small muted">Breaking and major news only: headlines, trades, injuries, signings.</p>
      <StoryList stories={stories} />
    </main>
  );
}

export function SportsFantasy() {
  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Fantasy</h1></div>
      <div className="empty">
        <h2>Coming before next season</h2>
        <p>This will help prepare the 2027 fantasy football draft (Sleeper league): off-season injuries, trades, free agency and rookies. We'll plan it together first.</p>
      </div>
    </main>
  );
}
