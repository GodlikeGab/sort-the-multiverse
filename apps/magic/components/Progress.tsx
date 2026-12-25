import { useNavigate } from 'react-router-dom';
import type { ProjectState } from '../api';
import { CATEGORIES } from '../cards';

/** One ring per card type; a tap swipes only that type. */
export function TypeRings({ projectId, s }: { projectId: number; s: ProjectState }) {
  const go = useNavigate();
  const c = 2 * Math.PI * 25;
  const types = [...CATEGORIES.filter((t) => s.byType[t]), ...Object.keys(s.byType).filter((t) => !(CATEGORIES as readonly string[]).includes(t))];
  return (
    <div className="type-rings">
      {types.map((t) => {
        const { total, reviewed } = s.byType[t];
        const done = reviewed >= total;
        return (
          <button key={t} type="button" className={`type-ring ${done ? 'done' : ''}`} disabled={done} aria-label={`${t}: ${reviewed} of ${total} decided`}
            onClick={() => { try { localStorage.setItem(`stm.typeFilter.${projectId}`, t); } catch { /* no filter then */ } go(`/magic/projects/${projectId}/swipe`); }}>
            <span className="tr-dial">
              <svg viewBox="0 0 60 60" aria-hidden><circle cx="30" cy="30" r="25" /><circle cx="30" cy="30" r="25" className="f" strokeDasharray={`${(reviewed / total) * c} ${c}`} /></svg>
              <b>{done ? '✓' : (total - reviewed).toLocaleString()}</b>
            </span>
            <span>{t}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The last two weeks as bars, and when the round ends at that pace (or at the goal, to begin with). */
export function Pace({ s }: { s: ProjectState }) {
  const days = s.days ?? [];
  const first = days.findIndex((d) => d.n > 0);
  // Whole days only, from the first one with a decision: days off count, today does not yet.
  const past = first < 0 ? [] : days.slice(first, -1);
  const own = past.length >= 3 ? past.reduce((a, d) => a + d.n, 0) / past.length : 0;
  const rate = own || s.today.goal;
  const n = Math.max(0, Math.ceil(s.remaining / rate) - 1);
  const end = new Date(Date.now() + n * 86400_000);
  const max = Math.max(s.today.goal, ...days.map((d) => d.n));
  return (
    <div className="pace">
      <strong>{n === 0 ? 'Today' : n > 730 ? 'Over two years' : end.toLocaleDateString(undefined, { month: 'long', day: 'numeric', ...(end.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) })}</strong>
      <span className="small muted">{own ? `for this round, at ${Math.max(1, Math.round(rate))} cards a day` : `for this round, at your goal of ${Math.max(1, Math.round(rate))} a day`}</span>
      {first >= 0 && (
        <div className="pace-bars" role="img" aria-label={`Cards decided per day, the last two weeks: ${days.map((d) => d.n).join(', ')}`}>
          <i className="goal" style={{ bottom: `${(s.today.goal / max) * 100}%` }} />
          {days.map((d) => <span key={d.date} className={d.n >= s.today.goal ? 'met' : ''}><u style={{ height: `${(d.n / max) * 100}%` }} /></span>)}
        </div>
      )}
      {first >= 0 && <div className="pace-ends small muted"><span>2 weeks ago</span><span>today</span></div>}
    </div>
  );
}
