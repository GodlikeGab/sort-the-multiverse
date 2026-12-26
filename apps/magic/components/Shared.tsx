import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { copyText } from '../../../shared/hooks';
import { say } from '../../../shared/say';
import { shareFile } from '../../../shared/share';
import { api, DECISION_META, type Card, type Decision, type ProjectState } from '../api';
import { localToday } from '../news';
import { GOAL_FROM } from '../store';
import { Stack } from './Deck';
import { Marks, OnTable } from './TableTop';

/** Moves a card of the current round to another list, and says so with an Undo. `changed` runs both times. */
export async function moveCard(projectId: number | string, card: Card, d: Decision, changed: () => void) {
  await api.swipe(projectId, card.id, d);
  changed();
  say(`${card.name}: ${DECISION_META[d].label.toLowerCase()}`, () => api.takeBack(projectId, card.id).then(changed));
}

/** No project yet: the table laid, and the way to begin. */
export const NoProjects = () => (
  <main className="page home-page">
    <section className="lead first">
      <OnTable><span className="lead-card"><Stack art={null} /></span></OnTable>
      <h1>Start sorting a deck</h1>
      <p className="muted">Choose a commander, then go through every card it can play, one swipe at a time.</p>
      <div className="lead-acts"><Link className="btn primary" to="/magic/new">New project</Link></div>
    </section>
  </main>
);

const VERDICTS: Decision[] = ['cut', 'maybe', 'keep'];

/** Where a card stands, and the way to change it: the three decisions, the present one lit. */
export function MoveButtons({ current, onMove }: { current: Decision | null; onMove: (d: Decision) => void }) {
  return (
    <div className="verdicts" role="group" aria-label="Your decision">
      {VERDICTS.map((d) => (
        <button key={d} type="button" className={`${d} ${d === current ? 'on' : ''}`} aria-pressed={d === current} onClick={() => d !== current && onMove(d)}>{DECISION_META[d].label}</button>
      ))}
    </div>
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
    return <div className="lead-acts"><Link className="btn primary" to={base}>{s.maybe > 0 ? `Settle the ${s.maybe.toLocaleString()} maybe${s.maybe === 1 ? '' : 's'}` : 'See how the round ended'}</Link></div>;
  }
  const open = s.session && s.session.done < s.session.size ? s.session : null;
  return (
    <div className="lead-acts two">
      <Link className="btn primary" to={base}>{s.reviewed ? 'Continue in order' : 'Start in order'}</Link>
      <Link className="btn" to={`${base}?mode=shuffle`}>{open?.done ? <span>Daily shuffle<small>{open.done} of {open.size}</small></span> : 'Daily shuffle'}</Link>
    </div>
  );
}

const ONE: Record<string, string> = { Sorceries: 'Sorcery', Other: 'Other' };
/** One of a kind: Creature, Sorcery, Land. */
export const one = (type: string) => ONE[type] ?? type.replace(/s$/, '');

/** The decklist as ManaBox reads it, as a file or copied. `version` reloads it. */
export function ExportButtons({ projectId, version, quiet }: { projectId: number | string; version: unknown; /** Another button leads the page. */ quiet?: boolean }) {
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
    } else say('The list could not be copied');
  }, [data]);

  return (
    <div className="lead-acts two">
      <button type="button" className={`btn ${quiet ? '' : 'primary'}`} disabled={!data?.text}
        onClick={() => data && void shareFile(new File([data.text], data.fileName, { type: 'text/plain' }))}>
        Export to ManaBox
      </button>
      <button type="button" className="btn" onClick={() => void copy()} disabled={!data?.text}>{copied ? 'Copied' : 'Copy the list'}</button>
    </div>
  );
}
