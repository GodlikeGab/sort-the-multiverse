import { useCallback, useEffect, useState } from 'react';
import { CountPill, daysTo, None, Trouble, Wait } from '../../../shared/bits';
import { usePull } from '../../../shared/pull';
import { api } from '../api';
import { useBanned } from '../bans';
import { moveCard } from '../components/Shared';
import { Marks, OnTable, SetSign } from '../components/TableTop';
import { banList, banNews, localToday, sets, type BanState, type Headline, type MtgSet } from '../news';

const fmtDay = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, { month: 'long', day: 'numeric', ...(d.slice(0, 4) === localToday().slice(0, 4) ? {} : { year: 'numeric' }) });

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

/** A set's name that needs two lines breaks after its colon ("Nauctis:" / "The Sunken Realm"). */
const atColon = (name: string) => { const i = name.indexOf(': '); return i < 0 ? name : <>{name.slice(0, i + 1)} <span>{name.slice(i + 2)}</span></>; };

/** The next set: its sign on the table, a mark lit for each day until it is out, and what is revealed so far. */
function NextSet({ s }: { s: MtgSet }) {
  const n = daysTo(s.date);
  return (
    <header className="set-hero">
      {s.icon && <OnTable lit={n}><SetSign src={s.icon} /></OnTable>}
      <h1>{atColon(s.name)}</h1>
      <span className="set-wait"><b className="figure">{n}</b>day{n === 1 ? '' : 's'}</span>
      <p className="muted">{new Date(`${s.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', ...(s.date.slice(0, 4) === localToday().slice(0, 4) ? {} : { year: 'numeric' }) })}</p>
      <a className="btn wide-btn" href={s.url} target="_blank" rel="noreferrer">{s.cards ? `See the ${s.cards} card${s.cards === 1 ? '' : 's'} revealed` : 'Its page on Scryfall'}</a>
    </header>
  );
}

/** A set as its sign cut into a stone; the ring goes out as its day comes, two days a mark. A tap opens it on Scryfall. */
function SetStone({ s }: { s: MtgSet }) {
  const n = daysTo(s.date);
  return (
    <a className="set-stone" href={s.url} target="_blank" rel="noreferrer">
      <span className="tr-dial"><Marks p={n > 0 ? Math.min(1, n / 100) : 0} />{s.icon && <img src={s.icon} alt="" loading="lazy" />}</span>
      <strong>{s.name}</strong>
      <span className="small muted">{fmtDay(s.date)}{n > 0 && s.cards ? `, ${s.cards} card${s.cards === 1 ? '' : 's'}` : ''}</span>
      {n > 0 && <CountPill date={s.date} />}
    </a>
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
  const first = upcoming.find((s) => s.type === 'expansion') ?? upcoming[0];
  const later = upcoming.filter((s) => s !== first);
  const recent = (all.data ?? []).filter((s) => s.date <= today).reverse();

  return (
    <main className="page news-page">
      {first && <NextSet s={first} />}

      <h2 className="sec-head">Bans</h2>
      <section className="bans">
        {!bans.data && !bans.error && <Wait as="lines" n={1} />}
        {bans.error && !bans.data && <Trouble onRetry={bans.retry}>The ban list isn’t loading right now.</Trouble>}
        {bans.data && <>
          {held && held.map((h) => (
            <div key={`${h.project}-${h.cardId}`} className="slip bad">
              <i className="ink" data-ico="ban" aria-hidden />
              <span><strong>{h.name} is banned</strong><span className="small muted">You keep it in {h.projectName}</span></span>
              <button type="button" className="btn sm" onClick={() => void api.cardsById([h.cardId]).then(([c]) => { if (c) void moveCard(h.project, c, 'cut', look); })}>Cut it</button>
            </div>
          ))}
          {held && !held.length && <p className="ban-clear"><i className="ink" data-ico="shieldcheck" aria-hidden />None of the cards you keep is banned</p>}
          {bans.data.changes.length === 0
            ? <p className="small muted mid-line">No change since {fmtDay(bans.data.since ?? bans.data.checkedAt)}</p>
            : bans.data.changes.map((c) => (
              <div key={c.date} className="ban-change">
                <p className="small muted">Seen {fmtDay(c.date)}</p>
                {c.banned.length > 0 && <p><b className="cut">Banned</b> {c.banned.join(', ')}</p>}
                {c.unbanned.length > 0 && <p><b className="keep">Unbanned</b> {c.unbanned.join(', ')}</p>}
              </div>
            ))}
          <details className="fold">
            <summary>All {bans.data.names.length} banned cards</summary>
            <ul className="fold-body ban-names">{bans.data.names.map((n) => <li key={n}>{n}</li>)}</ul>
          </details>
        </>}
      </section>

      <h2 className="sec-head">Headlines</h2>
      {!news.data && !news.error && <Wait as="lines" n={4} />}
      {news.error && !news.data && <Trouble onRetry={news.retry}>The headlines aren’t loading right now.</Trouble>}
      {news.data && news.data.length === 0 && <None ico="news">No ban news in the last four months</None>}
      <div className="news-list">
        {(allNews ? news.data ?? [] : (news.data ?? []).slice(0, HEADLINES)).map((n) => (
          <a key={n.url} className="news-item" href={n.url} target="_blank" rel="noreferrer">
            <span className="news-text"><span className="news-title">{n.title}</span><span className="small muted">{n.source}, {fmtDay(n.date)}</span></span>
          </a>
        ))}
      </div>
      {!allNews && (news.data?.length ?? 0) > HEADLINES && <button type="button" className="btn ghost wide-btn" onClick={() => setAllNews(true)}>All {news.data!.length} headlines</button>}

      {(!all.data || upcoming.length === 0 || later.length > 0) && <h2 className="sec-head">{first ? 'Sets after that' : 'Coming sets'}</h2>}
      {!all.data && !all.error && <Wait as="faces" n={3} />}
      {all.error && !all.data && <Trouble onRetry={all.retry}>The set list isn’t loading right now.</Trouble>}
      {all.data && upcoming.length === 0 && <None ico="calendar">No coming set is listed yet</None>}
      {later.length > 0 && <div className="set-stones">{later.map((s) => <SetStone key={s.code} s={s} />)}</div>}
      {recent.length > 0 && <>
        <h2 className="sec-head">Just released</h2>
        <div className="set-stones">{recent.map((s) => <SetStone key={s.code} s={s} />)}</div>
      </>}
    </main>
  );
}
