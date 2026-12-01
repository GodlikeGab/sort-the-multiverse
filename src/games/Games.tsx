import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Modal } from '../components/CardModal';
import { put, remove, uid, useCollection, useDoc } from '../hub/db';
import { when } from '../pages/BackupPage';
import {
  cachedNews, COL, LISTS, PLATFORMS, REASONS, refreshNews, saveGame, searchGames, steamAppIdFor, today,
  type Found, type Game, type GameList, type NewsItem, type Platform, type SetupItem,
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
            <span className="hint">Filled in automatically for games found on RAWG that are on Steam.</span>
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
        <Link className="btn primary" to="/games/add">＋ Add game</Link>
      </div>
      <div className="tabs">
        {LISTS.map((l) => (
          <button key={l.v} className={`tab ${tab === l.v ? 'on' : ''}`} onClick={() => pick(l.v)}>
            {l.label} <span className="count">{count(l.v)}</span>
          </button>
        ))}
      </div>
      {tab === 'completed' && perYear.length > 0 && (
        <p className="small muted" style={{ marginTop: 0 }}>Completed per year: {perYear.map(([y, n]) => `${y} ${n}`).join(' · ')}</p>
      )}
      {rows.length === 0 && <div className="empty"><p>Nothing here yet.</p><Link className="btn" to="/games/add">Add a game</Link></div>}
      <div className="game-rows">
        {rows.map((g) => (
          <button key={g.id} className="game-row" onClick={() => setOpen(g)}>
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
  const [settings, saveSettings, loaded] = useDoc<{ rawgKey?: string }>('gamesettings', {});
  const [keyDraft, setKeyDraft] = useState('');
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Found[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Found | null>(null);
  const [list, setList] = useState<GameList>('wishlist');
  const [owned, setOwned] = useState<Platform[]>([]);
  const games = useCollection<Game>(COL);
  const key = settings.rawgKey?.trim() || '';

  const search = async () => {
    if (!q.trim() || !key) return;
    setBusy(true); setError(null);
    try { setResults(await searchGames(q.trim(), key)); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };

  const add = async (f: Found | null, manual?: { title: string; released: string | null }) => {
    const t = new Date().toISOString();
    const g: Game = {
      id: uid(), title: f?.title ?? manual!.title, list, owned, cover: f?.cover ?? null,
      released: f ? f.released : manual!.released, platformsOut: f?.platformsOut ?? [],
      rawgId: f?.rawgId, steamAppId: null, addedAt: t, updatedAt: t,
      completedAt: list === 'completed' ? today() : null,
      hype: list === 'wishlist' ? 3 : undefined,
      backlogReason: list === 'backlog' ? 'unplayed' : undefined,
    };
    await put(COL, g);
    if (f && key) void steamAppIdFor(f.rawgId, key).then((id) => { if (id) void saveGame({ ...g, steamAppId: id }); });
    try { localStorage.setItem('stm.gamesTab', list); } catch { /* ignore */ }
    navigate('/games');
  };

  const [manualTitle, setManualTitle] = useState('');
  const [manualDate, setManualDate] = useState('');
  const already = (f: Found) => (games ?? []).some((g) => g.rawgId === f.rawgId);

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

      {loaded && !key && (
        <div className="panel stack" style={{ marginBottom: 14 }}>
          <h2>Connect the game database</h2>
          <p className="muted small" style={{ margin: 0 }}>
            Search, covers and release dates come from RAWG. It needs a free API key: create an account at{' '}
            <a href="https://rawg.io/apidocs" target="_blank" rel="noreferrer">rawg.io/apidocs ↗</a>, then paste the key here.
            It stays on this device. You can also add games by hand below.
          </p>
          <div className="row">
            <input className="input" style={{ flex: 1, minWidth: 180 }} value={keyDraft} placeholder="RAWG API key" autoCapitalize="none"
              spellCheck={false} onChange={(e) => setKeyDraft(e.target.value)} />
            <button className="btn primary" disabled={!keyDraft.trim()} onClick={() => saveSettings({ rawgKey: keyDraft.trim() })}>Save key</button>
          </div>
        </div>
      )}

      {key && (
        <div className="panel stack">
          <form className="row" onSubmit={(e) => { e.preventDefault(); void search(); }}>
            <input className="input" style={{ flex: 1, minWidth: 180 }} type="search" value={q} placeholder="Search for a game…" onChange={(e) => setQ(e.target.value)} />
            <button className="btn primary" disabled={busy || !q.trim()}>Search</button>
          </form>
          {error && <p className="error small" style={{ margin: 0 }}>{error}</p>}
          {busy && <div className="spinner" style={{ margin: '10px auto' }} />}
          {results?.length === 0 && <p className="muted small" style={{ margin: 0 }}>No games found.</p>}
          <div className="game-rows">
            {results?.map((f) => (
              <button key={f.rawgId} className="game-row" disabled={already(f)} onClick={() => setChosen(f)}>
                <Cover g={f} />
                <span className="game-text">
                  <span className="name">{f.title}</span>
                  <span className="small muted">{[year(f.released) || 'TBA', f.platformsOut.slice(0, 4).join(', ')].filter(Boolean).join(' · ')}{already(f) ? ' · already added' : ''}</span>
                </span>
              </button>
            ))}
          </div>
          <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => { if (confirm('Remove the saved RAWG key?')) saveSettings({ rawgKey: '' }); }}>Change API key</button>
        </div>
      )}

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
              <div><strong>{chosen.title}</strong><div className="small muted">{chosen.released ? fmtDate(chosen.released) : 'TBA'}</div></div>
            </div>
            {listPicker}
            <button className="btn primary" onClick={() => void add(chosen)}>Add</button>
          </div>
        </Modal>
      )}
    </main>
  );
}

/** Release dates of wishlisted games, as a timeline by month. */
export function GamesCalendar() {
  const games = useCollection<Game>(COL);
  if (!games) return <main className="page"><div className="spinner" /></main>;
  const wish = games.filter((g) => g.list === 'wishlist');
  const now = today();
  const upcoming = wish.filter((g) => g.released && g.released >= now).sort((a, b) => a.released!.localeCompare(b.released!));
  const out = wish.filter((g) => g.released && g.released < now).sort((a, b) => b.released!.localeCompare(a.released!));
  const tba = wish.filter((g) => !g.released);
  const months = new Map<string, Game[]>();
  for (const g of upcoming) {
    const k = g.released!.slice(0, 7);
    months.set(k, [...(months.get(k) ?? []), g]);
  }
  const monthName = (k: string) => new Date(`${k}-15T12:00:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const row = (g: Game) => (
    <div key={g.id} className="cal-row">
      <span className="cal-day">{g.released ? new Date(`${g.released}T12:00:00`).getDate() : '–'}</span>
      <Cover g={g} size={44} />
      <span className="game-text">
        <span className="name">{g.title}</span>
        <span className="small muted">{g.platformsOut.slice(0, 4).join(', ')}</span>
      </span>
      {(g.hype ?? 0) > 0 && <Hype value={g.hype ?? 0} />}
    </div>
  );
  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Release calendar</h1></div>
      {wish.length === 0 && <div className="empty"><p>Wishlisted games appear here by release date.</p></div>}
      {[...months.entries()].map(([k, gs]) => (
        <section key={k} className="cal-month"><h2>{monthName(k)}</h2>{gs.map(row)}</section>
      ))}
      {tba.length > 0 && <section className="cal-month"><h2>Not dated yet</h2>{tba.map(row)}</section>}
      {out.length > 0 && <section className="cal-month"><h2>Already out</h2>{out.map(row)}</section>}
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
      <div className="news-list">
        {data?.items.map((n) => (
          <a key={n.url + n.gameId} className="news-item" href={n.url} target="_blank" rel="noreferrer">
            <span className="news-game">{n.game}{n.official && <span className="official">Official</span>}</span>
            <span className="news-title">{n.title}</span>
            <span className="small muted">{n.source} · {new Date(n.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
          </a>
        ))}
      </div>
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
