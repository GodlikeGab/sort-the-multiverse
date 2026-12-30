import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { daysTo, None, Trouble, Wait } from '../../../shared/bits';
import { TONGUE } from '../../../shared/day';
import { usePull } from '../../../shared/pull';
import { api } from '../api';
import { useBanned } from '../bans';
import { moveCard } from '../components/Shared';
import { OnMold, SetSign } from '../components/Mold';
import { Timeline, useLine } from '../components/Timeline';
import { useLoad } from '../load';
import { banNews, bansShown, localToday, sets, type BanState, type Headline, type MtgSet } from '../news';

const fmtDay = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString(TONGUE, { month: 'long', day: 'numeric', ...(d.slice(0, 4) === localToday().slice(0, 4) ? {} : { year: 'numeric' }) });

/** A set's name that needs two lines breaks after its colon ("Nauctis:" / "The Sunken Realm"). */
export const atColon = (name: string) => { const i = name.indexOf(': '); return i < 0 ? name : <>{name.slice(0, i + 1)} <span>{name.slice(i + 2)}</span></>; };

/** The next set: its sign on the table, the mold filling over the last hundred days until it is out, and what is revealed so far. */
function NextSet({ s }: { s: MtgSet }) {
  const n = daysTo(s.date);
  return (
    <header className="set-hero">
      {s.icon && <OnMold lit={100 - n} burn={[]} high={0.3}><SetSign src={s.icon} /></OnMold>}
      <h1>{atColon(s.name)}</h1>
      <span className="set-wait"><b className="figure">{n}</b>day{n === 1 ? '' : 's'}</span>
      <p className="muted">{new Date(`${s.date}T12:00:00`).toLocaleDateString(TONGUE, { weekday: 'long', month: 'long', day: 'numeric', ...(s.date.slice(0, 4) === localToday().slice(0, 4) ? {} : { year: 'numeric' }) })}</p>
      {s.cards > 0 && <div className="hero-acts">
        <Link className="btn primary" to={`/magic/news/set/${s.code}`}>{s.cards} card{s.cards === 1 ? '' : 's'} revealed</Link>
        <Link className="btn" to={`/magic/news/set/${s.code}?show=prints`}>See all prints</Link>
      </div>}
    </header>
  );
}

/** Headlines shown before *Show all*, so the coming sets stay close. */
const HEADLINES = 4;

/** Magic news: the next set, the year's timeline of sets and Secret Lair sales, Commander bans and headlines. */
export default function MagicNews() {
  const bans = useLoad<BanState>(bansShown);
  const news = useLoad<Headline[]>(banNews);
  const all = useLoad<MtgSet[]>(sets);
  const { held, look } = useBanned(bans.data);
  const { every, w, again, error, retry } = useLine();
  const [allNews, setAllNews] = useState(false);
  usePull(() => Promise.all([bans.again(), news.again(), all.again(), again()]));
  const today = localToday();
  const upcoming = (all.data ?? []).filter((s) => s.date > today);
  const first = upcoming.find((s) => s.type === 'expansion') ?? upcoming[0];
  const counts = useMemo(() => new Map((all.data ?? []).map((s) => [s.code, s.cards])), [all.data]);

  return (
    <main className="page news-page">
      {first && <NextSet s={first} />}

      <h2 className="sec-head">Timeline</h2>
      <Timeline sets={every} w={w} counts={counts} error={error} retry={retry} />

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

    </main>
  );
}
