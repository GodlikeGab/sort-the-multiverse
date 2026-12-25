import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { scrub } from '../../../shared/hooks';
import type { ProjectState } from '../api';
import { CATEGORIES } from '../cards';

/** One ring per card type, filled by what is decided; a tap swipes only that type. */
export function TypeRings({ projectId, s }: { projectId: number; s: ProjectState }) {
  const go = useNavigate();
  const c = 2 * Math.PI * 27;
  const types = [...CATEGORIES.filter((t) => s.byType[t]), ...Object.keys(s.byType).filter((t) => !(CATEGORIES as readonly string[]).includes(t))];
  return (
    <div className={`type-rings ${types.length === 4 || types.length > 6 ? 'four' : ''}`}>
      {types.map((t) => {
        const { total, reviewed } = s.byType[t];
        const done = reviewed >= total;
        return (
          <button key={t} type="button" className={`type-ring ${done ? 'done' : ''}`} disabled={done} aria-label={`${t}: ${reviewed} of ${total} decided`}
            onClick={() => { try { localStorage.setItem(`stm.typeFilter.${projectId}`, t); } catch { /* no filter then */ } go(`/magic/projects/${projectId}/swipe`); }}>
            <span className="tr-dial">
              <svg viewBox="0 0 60 60" aria-hidden><circle cx="30" cy="30" r="27" />{reviewed > 0 && <circle cx="30" cy="30" r="27" className="f" strokeDasharray={`${(reviewed / total) * c} ${c}`} />}</svg>
              <b>{done ? <i className="ink" data-ico="check" /> : (total - reviewed).toLocaleString()}</b>
            </span>
            {t}
          </button>
        );
      })}
    </div>
  );
}

/** The last two weeks as bars, and when the round ends at that pace (or at the goal, to begin with). */
export function Pace({ s }: { s: ProjectState }) {
  const [at, setAt] = useState<number | null>(null);
  const days = s.days ?? [];
  const first = days.findIndex((d) => d.n > 0);
  // Whole days only, from the first one with a decision: days off count, today does not yet.
  const past = first < 0 ? [] : days.slice(first, -1);
  const own = past.length >= 3 ? past.reduce((a, d) => a + d.n, 0) / past.length : 0;
  const rate = own || s.today.goal;
  const n = Math.max(0, Math.ceil(s.remaining / rate) - 1);
  const end = new Date(Date.now() + n * 86400_000);
  const max = Math.max(s.today.goal, ...days.map((d) => d.n));
  const seen = at == null ? null : days[at];
  return (
    <div className="pace">
      <strong className="figure words">{n === 0 ? 'Today' : n > 730 ? 'Over two years' : end.toLocaleDateString(undefined, { month: 'long', day: 'numeric', ...(end.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) })}</strong>
      <p className="muted">{own ? `for the end of the round, at ${Math.max(1, Math.round(rate))} cards a day` : `for the end of the round, at your goal of ${Math.max(1, Math.round(rate))} a day`}</p>
      {first >= 0 && <>
        <div className="pace-bars" role="img" aria-label={`Cards decided per day, the last two weeks: ${days.map((d) => d.n).join(', ')}`} {...scrub(days.length, setAt)}>
          <i className="mark" style={{ bottom: `${(s.today.goal / max) * 100}%` }}><small>{s.today.goal}</small></i>
          {days.map((d, i) => <span key={d.date} className={`${d.n >= s.today.goal ? 'met' : ''} ${i === at ? 'at' : ''}`}><u style={{ height: `${(d.n / max) * 100}%` }} /></span>)}
        </div>
        <p className="pace-ends small muted">{seen ? <span className="one">{new Date(`${seen.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}: {seen.n.toLocaleString()}</span> : <><span>2 weeks ago</span><span>Today</span></>}</p>
      </>}
    </div>
  );
}
