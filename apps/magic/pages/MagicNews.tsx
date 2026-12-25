import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CountPill, daysTo, Trouble } from '../../../shared/bits';
import { usePull } from '../../../shared/pull';
import { api } from '../api';
import { useBanned } from '../bans';
import { moveCard } from '../components/Shared';
import { banList, banNews, localToday, sets, TYPE_LABEL, type BanState, type Headline, type MtgSet } from '../news';

const fmtDay = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

function useLoad<T>(load: (force?: boolean) => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [go, setGo] = useState(0);
  useEffect(() => {
    let alive = true;
    setError(null);
    load().then((d) => alive && setData(d)).catch((e) => alive && setError(e?.message ?? 'Could not load'));
    return () => { alive = false; };
  }, [load, go]);
  /** Asks again whatever is kept; what is on screen stays until the answer is there. */
  const again = useCallback(() => load(true).then(setData).catch(() => {}), [load]);
  return { data, error, again, retry: () => setGo((n) => n + 1) };
}

function SetRow({ s }: { s: MtgSet }) {
  const n = daysTo(s.date);
  const extras = [...new Set(s.extras.map((x) => (/commander/i.test(x) ? 'Commander decks' : x)))];
  return (
    <Link className="news-set-row" to={`/magic/sets/${s.code}`}>
      {s.icon ? <img className="set-icon" src={s.icon} alt="" loading="lazy" /> : <span className="set-icon" />}
      <span className="set-text">
        <strong>{s.name}</strong>
        <span className="small muted">{TYPE_LABEL[s.type] ?? s.type}{extras.length ? ` · with ${extras.join(', ')}` : ''}</span>
        <span className="small faint">{fmtDay(s.date)}{n > 0 && s.cards ? ` · ${s.cards} card${s.cards === 1 ? '' : 's'} revealed` : ''}</span>
      </span>
      {n >= 0 ? <CountPill date={s.date} /> : <span className="count-pill far">Out</span>}
    </Link>
  );
}

/** Headlines shown before *Show all*, so the coming sets stay close. */
const HEADLINES = 4;

/** Magic news: Commander ban-list changes and headlines, and upcoming sets. */
export default function MagicNews() {
  const bans = useLoad<BanState>(banList);
  const news = useLoad<Headline[]>(banNews);
  const all = useLoad<MtgSet[]>(sets);
  const { held, look } = useBanned(bans.data);
  const [allNews, setAllNews] = useState(false);
  usePull(() => Promise.all([bans.again(), news.again(), all.again()]));
  const today = localToday();
  const upcoming = (all.data ?? []).filter((s) => s.date > today);
  const first = upcoming.find((s) => TYPE_LABEL[s.type] === 'Expansion') ?? upcoming[0];
  const later = upcoming.filter((s) => s !== first);
  const recent = (all.data ?? []).filter((s) => s.date <= today).reverse();

  return (
    <main className="page" style={{ maxWidth: 760 }}>
      {first && (
        <Link className="set-hero" to={`/magic/sets/${first.code}`}>
          {first.icon && <img src={first.icon} alt="" />}
          <span className="label">Next set</span>
          <strong>{first.name}</strong>
          <span className="set-wait"><b>{daysTo(first.date)}</b>day{daysTo(first.date) === 1 ? '' : 's'}</span>
          <span className="small muted">{fmtDay(first.date)}</span>
          <span className="btn primary hero-go">{first.cards ? `See the ${first.cards} card${first.cards === 1 ? '' : 's'} revealed` : 'First look'}</span>
        </Link>
      )}
      <h2 className="news-head">Commander bans and unbans</h2>
      <section className="bans">
        {!bans.data && !bans.error && <div className="spinner" style={{ margin: '12px auto' }} />}
        {bans.error && !bans.data && <Trouble onRetry={bans.retry}>The ban list isn’t loading right now.</Trouble>}
        {bans.data && <>
          {held && held.map((h) => (
            <div key={`${h.project}-${h.cardId}`} className="panel ban-held">
              <span><strong>{h.name}</strong> is banned, and you keep it in {h.projectName}.</span>
              <button type="button" className="btn tint cut" onClick={() => void api.cardsById([h.cardId]).then(([c]) => { if (c) void moveCard(h.project, c, 'cut', look); })}>Cut it</button>
            </div>
          ))}
          {held && !held.length && <p className="ban-clear"><i className="ink" data-ico="shieldcheck" />None of the cards you keep is banned</p>}
          {bans.data.changes.length === 0
            ? <p className="small muted mid-line">No change since {fmtDay(bans.data.since ?? bans.data.checkedAt)}</p>
            : bans.data.changes.map((c) => (
              <div key={c.date} className="panel ban-change">
                <span className="label">Seen {fmtDay(c.date)}</span>
                {c.banned.length > 0 && <div><span className="ban-tag banned">Banned</span> {c.banned.join(', ')}</div>}
                {c.unbanned.length > 0 && <div><span className="ban-tag unbanned">Unbanned</span> {c.unbanned.join(', ')}</div>}
              </div>
            ))}
          <details className="fold">
            <summary>The ban list, {bans.data.names.length} cards</summary>
            <ul className="fold-body ban-names">{bans.data.names.map((n) => <li key={n}>{n}</li>)}</ul>
          </details>
        </>}
      </section>

      <h2 className="news-head">In the news</h2>
      {!news.data && !news.error && <div className="spinner" />}
      {news.error && !news.data && <Trouble onRetry={news.retry}>The headlines aren’t loading right now.</Trouble>}
      {news.data && news.data.length === 0 && <p className="small muted">No ban or unban news in the last four months.</p>}
      <div className="news-list">
        {(allNews ? news.data ?? [] : (news.data ?? []).slice(0, HEADLINES)).map((n) => (
          <a key={n.url} className="news-item" href={n.url} target="_blank" rel="noreferrer">
            <span className="news-title">{n.title}</span>
            <span className="small faint">{n.source} · {fmtDay(n.date)}</span>
          </a>
        ))}
      </div>
      {!allNews && (news.data?.length ?? 0) > HEADLINES && <button className="btn wide-btn" onClick={() => setAllNews(true)}>Show all {news.data!.length}</button>}

      {(!all.data || upcoming.length === 0 || later.length > 0) && <h2 className="news-head">{first ? 'Sets after that' : 'Upcoming sets'}</h2>}
      {!all.data && !all.error && <div className="spinner" />}
      {all.error && !all.data && <Trouble onRetry={all.retry}>The set list isn’t loading right now.</Trouble>}
      {all.data && upcoming.length === 0 && <p className="small muted">No upcoming paper set listed yet.</p>}
      {later.length > 0 && <div className="set-list">{later.map((s) => <SetRow key={s.code} s={s} />)}</div>}
      {recent.length > 0 && <>
        <h2 className="news-head">Just released</h2>
        <div className="set-list">{recent.map((s) => <SetRow key={s.code} s={s} />)}</div>
      </>}
    </main>
  );
}
