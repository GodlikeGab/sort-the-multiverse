import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDebounced } from '../../shared/hooks';
import { Modal } from '../../shared/Modal';
import { put, remove, uid, useCollection } from '../../shared/db';
import { when } from '../../shared/BackupPage';
import {
  cachedEvents, cachedNews, COL, LISTS, refreshEvents, PLATFORMS, REASONS, refreshNews, saveGame, searchSteam, searchWikipedia, mergeFound, today,
  type Found, type Game, type GameEvent, type GameList, type NewsItem, type Platform, type SetupItem,
} from './data';

const year = (d: string | null | undefined) => (d ? d.slice(0, 4) : '');
const fmtDate = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

function Cover({ g, size = 56 }: { g: { cover: string | null; title: string }; size?: number }) {
  return g.cover
    ? <img className="game-cover" src={g.cover} alt="" style={{ width: size }} loading="lazy" />
    : <span className="game-cover empty" style={{ width: size }}>{g.title.slice(0, 1)}</span>;
}

function Hype({ value, onChange }: { value: number; onChange?: (n: number) => void }) {
  return (
    <span className="hype" aria-label={`Hype ${value} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" className={n <= value ? 'on' : ''} disabled={!onChange}
          onClick={() => onChange?.(n === value ? n - 1 : n)} aria-label={`Hype ${n}`}>▲</button>
      ))}
    </span>
  );
}

function Toggle({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return <label className="check"><input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />{children}</label>;
}

/** Everything about one game, editable. */
function GameSheet({ game, onClose }: { game: Game; onClose: () => void }) {
  const [g, setG] = useState(game);
  const set = (patch: Partial<Game>) => {
    const next = { ...g, ...patch };
    if (patch.list === 'completed' && !next.completedAt) next.completedAt = today();
    setG(next);
    void saveGame(next);
  };
  const toggleOwned = (p: Platform) => set({ owned: g.owned.includes(p) ? g.owned.filter((x) => x !== p) : [...g.owned, p] });
  return (
    <Modal onClose={onClose} narrow>
      <div className="stack">
        <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
          <Cover g={g} size={72} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <input className="input" value={g.title} aria-label="Title" onChange={(e) => set({ title: e.target.value })} />
            <span className="small muted">{g.platformsOut.join(', ') || 'Platforms unknown'}</span>
          </div>
        </div>
        <div className="field">
          <span className="label">List</span>
          <div className="seg wrap">
            {LISTS.map((l) => <button key={l.v} type="button" className={g.list === l.v ? 'on' : ''} onClick={() => set({ list: l.v })}>{l.label}</button>)}
          </div>
        </div>
        <div className="field">
          <span className="label">I own it on</span>
          <div className="row">
            {PLATFORMS.map((p) => (
              <button key={p.v} type="button" className={`chip ${g.owned.includes(p.v) ? 'on' : ''}`} onClick={() => toggleOwned(p.v)}>{p.label}</button>
            ))}
          </div>
        </div>
        {g.list === 'backlog' && (
          <div className="field">
            <span className="label">Why it's in the backlog</span>
            <div className="row">
              {REASONS.map((r) => (
                <button key={r.v} type="button" className={`chip ${g.backlogReason === r.v ? 'on' : ''}`} onClick={() => set({ backlogReason: r.v })}>{r.label}</button>
              ))}
            </div>
          </div>
        )}
        {g.list === 'wishlist' && (
          <div className="field"><span className="label">Hype</span><Hype value={g.hype ?? 0} onChange={(n) => set({ hype: n })} /></div>
        )}
        {g.list === 'completed' && <>
          <Toggle on={!!g.favorite} onChange={(v) => set({ favorite: v })}>Favourite</Toggle>
          <div className="field">
            <label className="label" htmlFor="g-done">Completed on</label>
            <input id="g-done" className="input" type="date" value={g.completedAt ?? ''} onChange={(e) => set({ completedAt: e.target.value || null })} />
          </div>
        </>}
        <div className="field">
          <label className="label" htmlFor="g-rel">Release date</label>
          <input id="g-rel" className="input" type="date" value={g.released ?? ''} onChange={(e) => set({ released: e.target.value || null })} />
          {!g.released && <span className="hint">Empty means not announced (TBA).</span>}
        </div>
        <div className="field">
          <span className="label">News</span>
          <Toggle on={!!g.follow} onChange={(v) => set({ follow: v })}>Follow this game's news</Toggle>
          {g.follow && (
            <div className="seg">
              <button type="button" className={(g.newsDetail ?? 'all') === 'all' ? 'on' : ''} onClick={() => set({ newsDetail: 'all' })}>Everything</button>
              <button type="button" className={g.newsDetail === 'major' ? 'on' : ''} onClick={() => set({ newsDetail: 'major' })}>Major news only</button>
            </div>
          )}
        </div>
        {g.follow && (
          <div className="field">
            <label className="label" htmlFor="g-steam">Steam app id</label>
            <input id="g-steam" className="input" inputMode="numeric" value={g.steamAppId ?? ''} placeholder="Adds official Steam announcements"
              onChange={(e) => set({ steamAppId: Number(e.target.value.replace(/\D/g, '')) || null })} />
            <span className="hint">Filled in automatically for games found by search that are on Steam.</span>
          </div>
        )}
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button className="btn danger sm" onClick={() => { if (confirm(`Remove ${g.title}?`)) { void remove(COL, g.id); onClose(); } }}>Remove</button>
          <button className="btn primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </Modal>
  );
}

export function GamesLibrary() {
  const games = useCollection<Game>(COL);
  const [tab, setTab] = useState<GameList>(() => {
    try { return (localStorage.getItem('stm.gamesTab') as GameList) || 'playing'; } catch { return 'playing'; }
  });
  const [open, setOpen] = useState<Game | null>(null);
  const pick = (l: GameList) => { setTab(l); try { localStorage.setItem('stm.gamesTab', l); } catch { /* ignore */ } };

  const rows = useMemo(() => {
    const g = (games ?? []).filter((x) => x.list === tab);
    if (tab === 'wishlist') return g.sort((a, b) => (b.hype ?? 0) - (a.hype ?? 0) || (a.released ?? '9').localeCompare(b.released ?? '9'));
    if (tab === 'completed') return g.sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite) || (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
    if (tab === 'backlog') return g.sort((a, b) => (a.backlogReason ?? 'z').localeCompare(b.backlogReason ?? 'z') || a.title.localeCompare(b.title));
    return g.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [games, tab]);

  const perYear = useMemo(() => {
    const m = new Map<string, number>();
    for (const g of games ?? []) if (g.list === 'completed' && g.completedAt) m.set(year(g.completedAt), (m.get(year(g.completedAt)) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [games]);

  if (!games) return <main className="page"><div className="spinner" /></main>;
  const count = (l: GameList) => games.filter((g) => g.list === l).length;

  return (
    <main className="page">
      <div className="page-head">
        <h1>Games</h1>
        <span className="spacer" />
        <Link className="btn primary" to={`/games/add?list=${tab}`}>＋ Add game</Link>
      </div>
      <div className="tabs lists">
        {LISTS.map((l) => (
          <button key={l.v} className={`tab ${tab === l.v ? 'on' : ''}`} onClick={() => pick(l.v)}>
            {l.label} <span className="count">{count(l.v)}</span>
          </button>
        ))}
      </div>
      {tab === 'completed' && perYear.length > 0 && (
        <p className="small muted" style={{ marginTop: 0 }}>Completed per year: {perYear.map(([y, n]) => `${y} ${n}`).join(' · ')}</p>
      )}
      {rows.length === 0 && <div className="empty"><p>Nothing here yet.</p><Link className="btn" to={`/games/add?list=${tab}`}>Add a game</Link></div>}
      <div className="game-rows lib">
        {rows.map((g) => (
          <button key={g.id} className="game-row lib-card" onClick={() => setOpen(g)}
            style={g.cover ? ({ '--cover': `url("${g.cover}")` } as CSSProperties) : undefined}>
            <Cover g={g} />
            <span className="game-text">
              <span className="name">{g.favorite && <span className="fav">♥ </span>}{g.title}</span>
              <span className="small muted">
                {[
                  g.owned.map((o) => PLATFORMS.find((p) => p.v === o)?.label).join(', '),
                  tab === 'backlog' && g.backlogReason ? REASONS.find((r) => r.v === g.backlogReason)?.label : '',
                  tab === 'wishlist' ? (g.released ? fmtDate(g.released) : 'TBA') : '',
                  tab === 'completed' && g.completedAt ? `done ${year(g.completedAt)}` : '',
                  g.follow ? 'following' : '',
                ].filter(Boolean).join(' · ') || 'Tap to edit'}
              </span>
              {tab === 'wishlist' && (g.hype ?? 0) > 0 && <Hype value={g.hype ?? 0} />}
            </span>
          </button>
        ))}
      </div>
      {open && <GameSheet game={games.find((g) => g.id === open.id) ?? open} onClose={() => setOpen(null)} />}
    </main>
  );
}

export function AddGame() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState('');
  const typed = useDebounced(q.trim(), 450);
  const [results, setResults] = useState<Found[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [steamBusy, setSteamBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Found | null>(null);
  const [list, setList] = useState<GameList>(() => (LISTS.some((l) => l.v === params.get('list')) ? params.get('list') as GameList : 'wishlist'));
  const [owned, setOwned] = useState<Platform[]>([]);
  const games = useCollection<Game>(COL);

  // Results appear as you type (after a short pause); the newest search wins.
  // Wikipedia answers first; Steam (slower, through the relay) adds the games
  // Wikipedia has no article for, and app ids and covers for the ones it has.
  const seq = useRef(0);
  const search = useCallback(async (text: string) => {
    const n = ++seq.current;
    if (text.length < 2) { setResults(null); setBusy(false); setSteamBusy(false); return; }
    setBusy(true); setSteamBusy(true); setError(null);
    let wiki: Found[] | null = null;
    let steam: Found[] | null = null;
    let failed = 0;
    const show = () => { if (n === seq.current && (wiki || steam)) setResults(mergeFound(wiki ?? [], steam ?? [], text)); };
    const fail = () => { if (++failed === 2 && n === seq.current) setError('Could not reach Wikipedia or Steam. Check your connection.'); };
    await Promise.all([
      searchWikipedia(text).then((r) => { wiki = r; show(); }, fail).finally(() => { if (n === seq.current) setBusy(false); }),
      searchSteam(text).then((r) => { steam = r; show(); }, fail).finally(() => { if (n === seq.current) setSteamBusy(false); }),
    ]);
  }, []);
  useEffect(() => { void search(typed); }, [typed, search]);

  const add = async (f: Found | null, manual?: { title: string; released: string | null }) => {
    const t = new Date().toISOString();
    const g: Game = {
      id: uid(), title: f?.title ?? manual!.title, list, owned, cover: f?.cover ?? null,
      released: f ? f.released : manual!.released, platformsOut: f?.platformsOut ?? [],
      wikiId: f?.wikiId, steamAppId: f?.steamAppId ?? null, foundOn: f && !f.wikiId ? 'steam' : undefined, addedAt: t, updatedAt: t,
      completedAt: list === 'completed' ? today() : null,
      hype: list === 'wishlist' ? 3 : undefined,
      backlogReason: list === 'backlog' ? 'unplayed' : undefined,
    };
    await put(COL, g);
    try { localStorage.setItem('stm.gamesTab', list); } catch { /* ignore */ }
    navigate('/games');
  };

  const [manualTitle, setManualTitle] = useState('');
  const [manualDate, setManualDate] = useState('');
  const already = (f: Found) => (games ?? []).some((g) => (f.wikiId ? g.wikiId === f.wikiId : !!f.steamAppId && g.steamAppId === f.steamAppId));

  const listPicker = (
    <div className="stack" style={{ gap: 10 }}>
      <div className="field">
        <span className="label">Add to</span>
        <div className="seg wrap">
          {LISTS.map((l) => <button key={l.v} type="button" className={list === l.v ? 'on' : ''} onClick={() => setList(l.v)}>{l.label}</button>)}
        </div>
      </div>
      <div className="field">
        <span className="label">I own it on</span>
        <div className="row">
          {PLATFORMS.map((p) => (
            <button key={p.v} type="button" className={`chip ${owned.includes(p.v) ? 'on' : ''}`}
              onClick={() => setOwned((o) => (o.includes(p.v) ? o.filter((x) => x !== p.v) : [...o, p.v]))}>{p.label}</button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <Link to="/games" className="back-link">‹ Games</Link>
      <h1 style={{ marginBottom: 14 }}>Add a game</h1>

      <div className="panel stack">
        <form className="row" onSubmit={(e) => { e.preventDefault(); void search(q.trim()); }}>
          <input className="input" style={{ flex: 1, minWidth: 180 }} type="search" value={q} autoFocus
            placeholder="Type a game's name…" onChange={(e) => setQ(e.target.value)} />
        </form>
        {error && <p className="error small" style={{ margin: 0 }}>{error}</p>}
        {busy && <div className="spinner" style={{ margin: '10px auto' }} />}
        {!busy && !steamBusy && results?.length === 0 && <p className="muted small" style={{ margin: 0 }}>No games found. Try the full title, or add it by hand below.</p>}
        <div className="game-rows">
          {results?.map((f) => (
            <button key={f.wikiId ?? `steam:${f.steamAppId}`} className="game-row" disabled={already(f)} onClick={() => setChosen(f)}>
              <Cover g={f} />
              <span className="game-text">
                <span className="name">{f.title}</span>
                <span className="small muted">{[f.released ? year(f.released) : f.year ?? 'TBA', f.platformsOut.slice(0, 4).join(', '), !f.wikiId && 'from Steam'].filter(Boolean).join(' · ')}{already(f) ? ' · already added' : ''}</span>
              </span>
            </button>
          ))}
        </div>
        {results && !busy && steamBusy && <p className="muted small" style={{ margin: 0 }}>Checking Steam…</p>}
        {!results && <p className="muted small" style={{ margin: 0 }}>Games, covers, release dates and platforms come from Wikipedia and Steam, so a game shows up as soon as either has a page for it. No account or key needed.</p>}
      </div>

      <details className="panel" style={{ marginTop: 14 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 650 }}>Add by hand</summary>
        <div className="stack" style={{ marginTop: 12 }}>
          <input className="input" value={manualTitle} placeholder="Title" onChange={(e) => setManualTitle(e.target.value)} />
          <div className="field">
            <label className="label" htmlFor="m-date">Release date (optional)</label>
            <input id="m-date" className="input" type="date" value={manualDate} onChange={(e) => setManualDate(e.target.value)} />
          </div>
          {listPicker}
          <button className="btn primary" disabled={!manualTitle.trim()} onClick={() => void add(null, { title: manualTitle.trim(), released: manualDate || null })}>Add</button>
        </div>
      </details>

      {chosen && (
        <Modal onClose={() => setChosen(null)} narrow>
          <div className="stack">
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <Cover g={chosen} size={72} />
              <div><strong>{chosen.title}</strong><div className="small muted">{chosen.released ? fmtDate(chosen.released) : chosen.year ? `${chosen.year} (exact date not announced)` : 'TBA'}</div></div>
            </div>
            {listPicker}
            <button className="btn primary" onClick={() => void add(chosen)}>Add</button>
          </div>
        </Modal>
      )}
    </main>
  );
}

/**
 * The calendar: a month grid with release dates of wishlisted games and DLC and
 * updates of games you own (from Steam). Tap a day to list just that day.
 */
export function GamesCalendar() {
  const games = useCollection<Game>(COL);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [busy, setBusy] = useState(false);
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    const load = () => void cachedEvents().then(setEvents);
    load();
    const on = (e: Event) => { if ((e as CustomEvent).detail === 'cache:gameevents') load(); };
    window.addEventListener('stm:hub', on);
    setBusy(true);
    void refreshEvents().finally(() => { setBusy(false); load(); });
    return () => window.removeEventListener('stm:hub', on);
  }, []);

  if (!games) return <main className="page"><div className="spinner" /></main>;
  const byId = new Map(games.map((g) => [g.id, g]));
  const now = today();
  type Entry = { key: string; date: string; game: Game; event?: GameEvent };
  const entries: Entry[] = [
    ...games.filter((g) => g.list === 'wishlist' && g.released).map((g) => ({ key: g.id, date: g.released!, game: g })),
    ...events.filter((e) => byId.has(e.gameId)).map((e) => ({ key: e.id, date: e.date, game: byId.get(e.gameId)!, event: e })),
  ].sort((x, y) => x.date.localeCompare(y.date));
  const onDay = new Map<string, Entry[]>();
  for (const e of entries) onDay.set(e.date, [...(onDay.get(e.date) ?? []), e]);
  const tba = games.filter((g) => g.list === 'wishlist' && !g.released);

  // The grid: weeks from Sunday, padded with the neighbouring months' days.
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const start = new Date(y, m - 1, 1 - first.getDay());
  const weeks = Math.ceil((first.getDay() + new Date(y, m, 0).getDate()) / 7);
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const days = Array.from({ length: weeks * 7 }, (_, i) => iso(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)));
  const shift = (n: number) => { const d = new Date(y, m - 1 + n, 1); setMonth(iso(d).slice(0, 7)); setPicked(null); };
  const title = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2026, 1, 1 + i).toLocaleDateString(undefined, { weekday: 'narrow' }));
  const shown = entries.filter((e) => (picked ? e.date === picked : e.date.startsWith(month)));
  const tag = (e: Entry) => (e.event ? e.event.kind : 'release');
  const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

  const row = (e: Entry) => {
    const body = (
      <>
        <span className="cal-day wide">{e.date ? new Date(`${e.date}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '–'}</span>
        <Cover g={e.game} size={44} />
        <span className="game-text">
          <span className="name">{e.game.title}</span>
          <span className="small muted">
            <span className={`cal-tag ${tag(e)}`}>{e.event ? (e.event.kind === 'dlc' ? 'DLC' : 'Update') : 'Release'}</span>{' '}
            {e.event ? e.event.title : e.game.platformsOut.slice(0, 4).join(', ')}
          </span>
        </span>
        {!e.event && (e.game.hype ?? 0) > 0 && <Hype value={e.game.hype ?? 0} />}
      </>
    );
    return e.event
      ? <a key={e.key} className="cal-row" href={e.event.url} target="_blank" rel="noreferrer">{body}</a>
      : <div key={e.key} className="cal-row">{body}</div>;
  };

  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div className="cal-head">
        <button className="btn sm cal-nav" aria-label="Previous month" onClick={() => shift(-1)}>‹</button>
        <h1>{title}</h1>
        <button className="btn sm cal-nav" aria-label="Next month" onClick={() => shift(1)}>›</button>
      </div>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        {month !== now.slice(0, 7)
          ? <button className="btn ghost sm" onClick={() => { setMonth(now.slice(0, 7)); setPicked(null); }}>Today</button>
          : <span />}
        {busy && <span className="muted small">Updating…</span>}
      </div>

      <div className="cal-grid" role="grid" aria-label={title}>
        {weekdays.map((w, i) => <span key={i} className="cal-wd">{w}</span>)}
        {days.map((d) => {
          const list = onDay.get(d) ?? [];
          const cls = ['cal-cell', d.startsWith(month) ? '' : 'other', d === now ? 'today' : '', d === picked ? 'picked' : '', list.length ? 'has' : ''].join(' ');
          return (
            <button key={d} className={cls} onClick={() => setPicked(picked === d ? null : d)} aria-label={`${fmt(d)}${list.length ? `, ${list.length} item${list.length > 1 ? 's' : ''}` : ''}`}>
              <span className="n">{Number(d.slice(8))}</span>
              {list[0] && (list[0].game.cover
                ? <img className={`cal-thumb ${tag(list[0])}`} src={list[0].game.cover} alt="" loading="lazy" />
                : <span className={`cal-thumb empty ${tag(list[0])}`}>{list[0].game.title.slice(0, 1)}</span>)}
              {list.length > 1 && <span className="cal-more">+{list.length - 1}</span>}
            </button>
          );
        })}
      </div>
      <div className="cal-legend small muted">
        <span><i className="release" /> Release</span><span><i className="dlc" /> DLC</span><span><i className="update" /> Update</span>
      </div>

      <section className="cal-month">
        <h2>{picked ? fmt(picked) : `In ${first.toLocaleDateString(undefined, { month: 'long' })}`}</h2>
        {shown.length ? shown.map(row) : <p className="muted small" style={{ margin: '6px 0' }}>{picked ? 'Nothing on this day.' : 'Nothing this month.'}</p>}
      </section>
      {tba.length > 0 && !picked && (
        <section className="cal-month"><h2>Not dated yet</h2>{tba.map((g) => row({ key: g.id, date: '', game: g }))}</section>
      )}
      <p className="muted small">
        Wishlisted games show on their release day. DLC and updates come from Steam, for games on your Playing, Backlog and Completed lists that are on Steam; small patches are left out.
      </p>
    </main>
  );
}

export function GamesNews() {
  const games = useCollection<Game>(COL);
  const [data, setData] = useState<{ items: NewsItem[]; at: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const followed = (games ?? []).filter((g) => g.follow);
  const load = () => void cachedNews().then(setData);

  useEffect(() => {
    load();
    const on = (e: Event) => { if ((e as CustomEvent).detail === 'cache:gamenews') load(); };
    window.addEventListener('stm:hub', on);
    setBusy(true);
    void refreshNews().finally(() => { setBusy(false); load(); });
    return () => window.removeEventListener('stm:hub', on);
  }, []);

  // Official posts are pinned above press coverage.
  const official = (data?.items ?? []).filter((n) => n.official);
  const press = (data?.items ?? []).filter((n) => !n.official);
  const item = (n: NewsItem) => (
    <a key={n.url + n.gameId} className="news-item" href={n.url} target="_blank" rel="noreferrer">
      <span className="news-game">{n.game}{n.official && <span className="official">Official</span>}</span>
      <span className="news-title">{n.title}</span>
      <span className="small muted">{n.source} · {new Date(n.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
    </a>
  );

  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div className="page-head">
        <h1>Game news</h1>
        <span className="spacer" />
        <button className="btn sm" disabled={busy || followed.length === 0}
          onClick={() => { setBusy(true); void refreshNews(true).finally(() => { setBusy(false); load(); }); }}>
          {busy ? 'Updating…' : 'Refresh'}
        </button>
      </div>
      <p className="small muted" style={{ marginTop: 0 }}>
        {followed.length
          ? `Following ${followed.length} game${followed.length === 1 ? '' : 's'} · updated ${when(data?.at ?? null)}. News from the last ${45} days.`
          : 'Follow a game (tap it in the Library) to see its news here.'}
      </p>
      {busy && !data?.items.length && <div className="spinner" />}
      {data && data.items.length === 0 && followed.length > 0 && !busy && <p className="muted">No news found yet.</p>}
      {official.length > 0 && <>
        <h2 className="news-head">From the developers</h2>
        <div className="news-list">{official.map(item)}</div>
      </>}
      {press.length > 0 && <>
        {official.length > 0 && <h2 className="news-head">Press</h2>}
        <div className="news-list">{press.map(item)}</div>
      </>}
    </main>
  );
}

const TAGS: { v: SetupItem['tag']; label: string }[] = [
  { v: 'do', label: 'Do' }, { v: 'buy', label: 'Buy' }, { v: 'someday', label: 'Someday' },
];

/** The gaming-setup to-do list. */
export function GamesSetup() {
  const items = useCollection<SetupItem>('setup');
  const [text, setText] = useState('');
  const [tag, setTag] = useState<SetupItem['tag']>('do');
  const [showDone, setShowDone] = useState(false);
  if (!items) return <main className="page"><div className="spinner" /></main>;
  const add = () => {
    if (!text.trim()) return;
    void put('setup', { id: uid(), text: text.trim(), tag, done: false, createdAt: new Date().toISOString() });
    setText('');
  };
  const done = items.filter((i) => i.done);
  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Setup</h1></div>
      <form className="panel stack" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <input className="input" value={text} placeholder="e.g. clean keyboard, desk chair, PS6" onChange={(e) => setText(e.target.value)} />
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="seg">
            {TAGS.map((t) => <button key={t.v} type="button" className={tag === t.v ? 'on' : ''} onClick={() => setTag(t.v)}>{t.label}</button>)}
          </div>
          <button className="btn primary sm" disabled={!text.trim()}>Add</button>
        </div>
      </form>
      {TAGS.map((t) => {
        const open = items.filter((i) => i.tag === t.v && !i.done).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        if (!open.length) return null;
        return (
          <section key={t.v} style={{ marginTop: 18 }}>
            <h2 className={`setup-head ${t.v}`}>{t.label} <span className="muted small">{open.length}</span></h2>
            {open.map((i) => (
              <label key={i.id} className="setup-row">
                <input type="checkbox" checked={false} onChange={() => void put('setup', { ...i, done: true })} />
                <span>{i.text}</span>
              </label>
            ))}
          </section>
        );
      })}
      {items.length === 0 && <p className="muted" style={{ marginTop: 16 }}>Nothing on the list yet.</p>}
      {done.length > 0 && (
        <section style={{ marginTop: 18 }}>
          <button className="btn ghost sm" onClick={() => setShowDone((s) => !s)}>{showDone ? 'Hide' : 'Show'} done ({done.length})</button>
          {showDone && done.map((i) => (
            <div key={i.id} className="setup-row done">
              <input type="checkbox" checked onChange={() => void put('setup', { ...i, done: false })} aria-label={`Mark ${i.text} not done`} />
              <span>{i.text}</span>
              <button className="btn ghost sm" style={{ marginLeft: 'auto' }} onClick={() => void remove('setup', i.id)} aria-label={`Delete ${i.text}`}>✕</button>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
