import { Wait } from '../../../shared/bits';
import { Link } from 'react-router-dom';
import { Fragment, useCallback, useEffect, useState, type ReactNode } from 'react';
import { api, DECISION_META, type Card, type RoundInfo, type Decision, type ProjectState } from '../api';
import { categoryOf } from '../cards';
import { copyText, useDebounced } from '../../../shared/hooks';
import { say } from '../../../shared/say';
import { shareFile } from '../../../shared/share';
import { localToday } from '../news';
import { GOAL_FROM } from '../store';
import { CardModal, CardTile } from './CardModal';
import { Emblem } from './Emblem';
import { Marks } from './TableTop';
import { Threads } from './Threads';

/** Moves a card of the current round to another list, and says so with an Undo. `changed` runs both times. */
export async function moveCard(projectId: number | string, card: Card, d: Decision, changed: () => void) {
  await api.swipe(projectId, card.id, d);
  changed();
  say(`${card.name}: ${DECISION_META[d].label.toLowerCase()}`, () => api.takeBack(projectId, card.id).then(changed));
}

const VERDICTS: Decision[] = ['cut', 'maybe', 'keep'];

/** Where a card stands, and the way to change it: the three decisions, the present one lit. */
export function MoveButtons({ current, onMove }: { current: string; onMove: (d: Decision) => void }) {
  return (
    <div className="verdicts" role="group" aria-label="Your decision">
      {VERDICTS.map((d) => (
        <button key={d} type="button" className={`${d} ${d === current ? 'on' : ''}`} aria-pressed={d === current} onClick={() => d !== current && onMove(d)}>{DECISION_META[d].label}</button>
      ))}
    </div>
  );
}

/**
 * One list of a round (keep / cut / maybe), grouped by card type and
 * sorted A–Z inside each type. `action` adds controls to the card dialog.
 */
export function CardList({ projectId, round, list, action, version = 0, search = '' }: {
  projectId: number | string;
  round: number;
  list: string;
  action?: (card: Card, close: () => void) => ReactNode;
  version?: number; // bump to reload
  search?: string; // name filter
}) {
  const q = useDebounced(search, 250);
  const [cards, setCards] = useState<Card[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [open, setOpen] = useState<Card | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setBusy(true);
    api.roundCards(projectId, round, list, 0, q)
      .then((r) => { if (!cancelled) { setCards(r.cards); setTotal(r.total); } })
      .finally(() => !cancelled && setBusy(false));
    return () => { cancelled = true; };
  }, [projectId, round, list, version, q]);

  const more = () => {
    setBusy(true);
    api.roundCards(projectId, round, list, cards.length, q)
      .then((r) => setCards((c) => [...c, ...r.cards]))
      .finally(() => setBusy(false));
  };

  return (
    <>
      {total === 0 && <p className="muted mid-line none">{q ? 'No card with that name here' : 'No cards here'}</p>}
      <div className="card-wall">
        {cards.map((c, i) => {
          const cat = categoryOf(c.typeLine);
          const first = i === 0 || categoryOf(cards[i - 1].typeLine) !== cat;
          return (
            <Fragment key={c.id}>
              {first && <h2 className="group-head">{cat}</h2>}
              <CardTile card={c} onClick={() => setOpen(c)} />
            </Fragment>
          );
        })}
      </div>
      {busy && <Wait as="cards" n={cards.length ? 3 : 9} />}
      {!busy && total != null && cards.length < total && (
        <button type="button" className="btn wide-btn" onClick={more}>Show more, {(total - cards.length).toLocaleString()} left</button>
      )}
      {open && (
        <CardModal card={open} pid={projectId} onClose={() => setOpen(null)} actions={action?.(open, () => setOpen(null))} />
      )}
    </>
  );
}

/** Today's count against the daily goal, and what the round still holds. */
export function Goal({ s }: { s: ProjectState }) {
  const { n, goal, done } = s.today;
  return (
    <p className={`goal ${done ? 'met' : ''}`}>
      <span><b>{n.toLocaleString()}</b>{done ? 'today, goal met' : `of ${goal} today`}</span><span><b>{(s.remaining || !s.maybe ? s.remaining : s.maybe).toLocaleString()}</b>{s.remaining || !s.maybe ? 'left' : 'maybe'}</span>
    </p>
  );
}

/**
 * This week, Monday first: a ring a day, filled by that day's decisions and ticked when the goal was
 * met. A day without any is simply empty (no streak counter).
 */
export function Week({ s }: { s: ProjectState }) {
  const today = localToday();
  const of = new Map(s.days.map((d) => [d.date, d.n]));
  const met = s.week.filter((w) => w.done).length;
  const sum = s.week.reduce((n, w) => n + (of.get(w.date) ?? 0), 0);
  return (
    <div className="week">
      <div className="week-days" role="img" aria-label={`Daily goal met on ${met} day${met === 1 ? '' : 's'} this week`}>
        {s.week.map((w) => (
          <span key={w.date} className={`${w.done ? 'done' : ''} ${w.date === today ? 'today' : ''} ${w.date > today ? 'later' : ''}`}>
            <i>{!w.done && <Marks p={Math.min(1, (of.get(w.date) ?? 0) / Math.max(1, s.today.goal))} n={30} thick={13} />}</i>{new Date(`${w.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'narrow' })}
          </span>
        ))}
      </div>
      <p className="small muted">{today < GOAL_FROM ? 'Goal days count from Monday, January 4' : `${sum.toLocaleString()} decided, ${met} goal day${met === 1 ? '' : 's'}`}</p>
    </div>
  );
}

/** The round so far in three figures, each a way into that list. */
export function Tally({ projectId, s }: { projectId: number; s: ProjectState }) {
  const to = `/magic/projects/${projectId}/rounds/${s.round}?list=`;
  return (
    <div className="stat-tiles tally">
      {(['keep', 'maybe', 'cut'] as Decision[]).map((d) => (
        <Link key={d} className="stat-tile" to={`${to}${d}`}><span className="big">{s[d].toLocaleString()}</span><span className={`cap ${d}`}>{d === 'keep' ? 'kept' : d}</span></Link>
      ))}
    </div>
  );
}

/**
 * The ways into swiping: in order, or a daily shuffle batch (resumed if one is
 * in progress). Once the round has no cards left to review, one button leads on.
 */
export function SwipeButtons({ projectId, s }: { projectId: number; s: ProjectState }) {
  const base = `/magic/projects/${projectId}/swipe`;
  if (s.remaining === 0) {
    return <div className="lead-acts no-ico"><Link className="btn primary" to={base}>{s.maybe > 0 ? `Settle the ${s.maybe.toLocaleString()} maybe${s.maybe === 1 ? '' : 's'}` : 'See how the round ended'}</Link></div>;
  }
  const open = s.session && s.session.done < s.session.size ? s.session : null;
  return (
    <div className="lead-acts two no-ico">
      <Link className="btn primary" to={base}>{s.reviewed ? 'Continue in order' : 'Start in order'}</Link>
      <Link className="btn" to={`${base}?mode=shuffle`}>{open?.done ? <span>Daily shuffle<small>{open.done} of {open.size}</small></span> : 'Daily shuffle'}</Link>
    </div>
  );
}

/** The cards kept so far, standing in a row you can slide through. A tap opens the card, which can still be moved. */
export function KeptStrip({ projectId, round, version, onChanged }: { projectId: number | string; round: number; version: unknown; onChanged: () => void }) {
  const [cards, setCards] = useState<Card[]>([]);
  const [open, setOpen] = useState<Card | null>(null);
  useEffect(() => {
    let cancelled = false;
    api.roundCards(projectId, round, 'keep').then((r) => !cancelled && setCards(r.cards.slice(0, 60))).catch(() => {});
    return () => { cancelled = true; };
  }, [projectId, round, version]);
  if (!cards.length) return null;
  return (
    <>
      <div className="kept-strip">
        {cards.map((c) => (
          <button type="button" key={c.id} aria-label={c.name} onClick={() => setOpen(c)}>
            {c.images.normal ? <img src={c.images.normal} alt="" loading="lazy" /> : <span className="plain-card">{c.name}</span>}
          </button>
        ))}
      </div>
      {open && <CardModal card={open} pid={projectId} onClose={() => setOpen(null)}
        actions={<MoveButtons current="keep" onMove={(d) => void moveCard(projectId, open, d, onChanged).then(() => setOpen(null))} />} />}
    </>
  );
}

/** The rounds one under the other, each as wide as its pool, its threads drawing together to the cards kept. */
export function Funnel({ projectId, rounds }: { projectId: number | string; rounds: RoundInfo[] }) {
  if (!rounds.length) return null;
  const last = rounds[rounds.length - 1];
  const max = Math.max(1, ...rounds.map((r) => r.pool));
  return (
    <div className="funnel">
      {rounds.map((r, i) => {
        const next = i + 1 < rounds.length ? rounds[i + 1].pool : last.keep;
        return (
          <Link key={r.number} to={`/magic/projects/${projectId}/rounds/${r.number}`} className="funnel-step">
            <span className="small">Round {r.number}</span>
            <strong>{r.pool.toLocaleString()}</strong>
            <Threads total={r.pool} kept={r.keep} left={r.undecided + r.maybe} from={r.pool / max} to={next / max} />
            <span className="small">{[`${r.cut.toLocaleString()} cut`, r.maybe ? `${r.maybe} maybe` : '', r.undecided ? `${r.undecided.toLocaleString()} left` : ''].filter(Boolean).join(', ')}</span>
          </Link>
        );
      })}
      <div className="funnel-end"><strong>{last.keep.toLocaleString()}</strong><span>kept</span></div>
    </div>
  );
}

const ONE: Record<string, string> = { Sorceries: 'Sorcery', Other: 'Other' };
/** One of a kind: Creature, Sorcery, Land. */
export const one = (type: string) => ONE[type] ?? type.replace(/s$/, '');

/** Cards by type: a sign for each, its ring lit by its share of them all. */
export const TypeRings = ({ types, of }: { types: { type: string; count: number }[]; of: number }) => (
  <div className={`type-rings ${types.length === 4 || types.length > 6 ? 'four' : ''}`}>
    {types.map((t) => (
      <div key={t.type} className="type-ring"><span className="tr-dial"><Marks p={t.count / Math.max(1, of)} /><Emblem type={t.type} /></span><b>{t.count}</b>{t.count === 1 ? one(t.type) : t.type}</div>
    ))}
  </div>
);
/** The kept cards by type. */
export function DeckStats({ projectId, version }: { projectId: number | string; version: unknown }) {
  const [d, setD] = useState<Awaited<ReturnType<typeof api.deckStats>> | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.deckStats(projectId).then((x) => !cancelled && setD(x)).catch(() => {});
    return () => { cancelled = true; };
  }, [projectId, version]);

  if (!d) return null;
  if (!d.count) return <p className="muted mid-line none">Nothing kept yet this round</p>;
  return <TypeRings types={d.byType} of={d.count} />;
}

/** ManaBox-style decklist with download and copy buttons. `version` reloads it. */
export function ExportBox({ projectId, version, quiet }: { projectId: number | string; version: unknown; /** Another button leads the page. */ quiet?: boolean }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof api.exportDeck>> | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.exportDeck(projectId).then((d) => !cancelled && setData(d)).catch(() => {});
    return () => { cancelled = true; };
  }, [projectId, version]);

  const copy = useCallback(async () => {
    if (!data) return;
    if (await copyText(data.text)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }, [data]);

  if (!data) return null;
  return (
    <div className="export-box">
      <div className="lead-acts">
        <button type="button" className={`btn ${quiet ? '' : 'primary'}`} disabled={!data.text}
          onClick={() => void shareFile(new File([data.text], data.fileName, { type: 'text/plain' }))}>
          Export to ManaBox
        </button>
        <button type="button" className="btn" onClick={() => void copy()} disabled={!data.text}>{copied ? 'Copied' : 'Copy the list'}</button>
      </div>
      <details className="tuck">
        <summary>{data.count} card{data.count === 1 ? '' : 's'}</summary>
        <textarea className="input export" readOnly value={data.text} rows={Math.min(16, Math.max(4, data.text.split('\n').length))}
          aria-label="The decklist" placeholder="Nothing kept yet" onFocus={(e) => e.currentTarget.select()} />
      </details>
    </div>
  );
}
