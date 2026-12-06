import { useEffect, useState } from 'react';
import { banList, banNews, sets, TYPE_LABEL, type BanState, type Headline, type MtgSet } from '../magic/news';

const fmtDay = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const daysUntil = (d: string) => {
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((new Date(`${d}T00:00:00`).getTime() - t.getTime()) / 86400_000);
};

function useLoad<T>(load: (force?: boolean) => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    load().then((d) => alive && setData(d)).catch((e) => alive && setError(e?.message ?? 'Could not load'));
    return () => { alive = false; };
  }, [load]);
  return { data, error };
}

function SetRow({ s }: { s: MtgSet }) {
  const n = daysUntil(s.date);
  const extras = [...new Set(s.extras.map((x) => (/commander/i.test(x) ? 'Commander decks' : x)))];
  return (
    <a className="news-set-row" href={s.url} target="_blank" rel="noreferrer">
      {s.icon ? <img className="set-icon" src={s.icon} alt="" loading="lazy" /> : <span className="set-icon" />}
      <span className="set-text">
        <strong>{s.name}</strong>
        <span className="small muted">{TYPE_LABEL[s.type] ?? s.type}{extras.length ? ` · with ${extras.join(', ')}` : ''}</span>
        <span className="small faint">{fmtDay(s.date)}{n > 0 && s.cards ? ` · ${s.cards} card${s.cards === 1 ? '' : 's'} revealed` : ''}</span>
      </span>
      <span className={`set-when ${n <= 0 ? 'out' : ''}`}>{n > 1 ? `${n} days` : n === 1 ? 'Tomorrow' : n === 0 ? 'Today' : 'Out'}</span>
    </a>
  );
}

/** Magic news: Commander ban-list changes and headlines, and upcoming sets. */
export default function MagicNews() {
  const bans = useLoad<BanState>(banList);
  const news = useLoad<Headline[]>(banNews);
  const all = useLoad<MtgSet[]>(sets);
  const [showList, setShowList] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = (all.data ?? []).filter((s) => s.date > today);
  const recent = (all.data ?? []).filter((s) => s.date <= today).reverse();

  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Magic news</h1></div>

      <h2 className="news-head">Commander bans and unbans</h2>
      <section className="panel stack" style={{ gap: 12 }}>
        {!bans.data && !bans.error && <div className="spinner" style={{ margin: '12px auto' }} />}
        {bans.error && !bans.data && <p className="small error" style={{ margin: 0 }}>{bans.error}</p>}
        {bans.data && <>
          {bans.data.changes.length === 0
            ? <p className="small muted" style={{ margin: 0 }}>No change to the ban list since the app started watching it ({fmtDay(bans.data.since ?? bans.data.checkedAt)}). Changes show up here within a day of an announcement.</p>
            : bans.data.changes.map((c) => (
              <div key={c.date} className="ban-change">
                <span className="label">Seen {fmtDay(c.date)}</span>
                {c.banned.length > 0 && <div><span className="ban-tag banned">Banned</span> {c.banned.join(', ')}</div>}
                {c.unbanned.length > 0 && <div><span className="ban-tag unbanned">Unbanned</span> {c.unbanned.join(', ')}</div>}
              </div>
            ))}
          <button type="button" className="channel-head" onClick={() => setShowList(!showList)} aria-expanded={showList}>
            <span>Current ban list</span>
            <span className="small muted">{bans.data.names.length} cards {showList ? '▴' : '▾'}</span>
          </button>
          {showList && <p className="small ban-names">{bans.data.names.join(' · ')}</p>}
        </>}
      </section>

      <h2 className="news-head">In the news</h2>
      {!news.data && !news.error && <div className="spinner" />}
      {news.error && !news.data && <p className="small error">{news.error}</p>}
      {news.data && news.data.length === 0 && <p className="small muted">No ban or unban news in the last four months.</p>}
      <div className="news-list">
        {(news.data ?? []).map((n) => (
          <a key={n.url} className="news-item" href={n.url} target="_blank" rel="noreferrer">
            <span className="news-title">{n.title}</span>
            <span className="small faint">{n.source} · {fmtDay(n.date)}</span>
          </a>
        ))}
      </div>

      <h2 className="news-head">Upcoming sets</h2>
      {!all.data && !all.error && <div className="spinner" />}
      {all.error && !all.data && <p className="small error">{all.error}</p>}
      {all.data && upcoming.length === 0 && <p className="small muted">No upcoming paper set listed yet.</p>}
      {upcoming.length > 0 && <div className="set-list">{upcoming.map((s) => <SetRow key={s.code} s={s} />)}</div>}
      {recent.length > 0 && <>
        <h2 className="news-head">Just released</h2>
        <div className="set-list">{recent.map((s) => <SetRow key={s.code} s={s} />)}</div>
      </>}
      <p className="small faint" style={{ marginTop: 18 }}>Bans: Scryfall's Commander legality, checked twice a day. Headlines: Bing News, ban and unban stories only. Sets: Scryfall.</p>
    </main>
  );
}
