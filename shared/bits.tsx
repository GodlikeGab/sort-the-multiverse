/** Small pieces every app shows the same way (sixteenth pass, December 2026). */
import { Link } from 'react-router-dom';

/** Whole days from today to a date ("2027-02-05" or a full timestamp). */
export function daysTo(date: string): number {
  const day = date.length === 10 ? new Date(`${date}T00:00:00`) : new Date(date);
  const now = new Date();
  return Math.round((Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400_000);
}

/** How long until a date, as a pill: bright today and tomorrow, quiet when it is far off, nothing once past. */
export function CountPill({ date }: { date: string }) {
  const n = daysTo(date);
  if (n < 0 || Number.isNaN(n)) return null;
  const text = n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 60 ? `${n} days` : `${Math.round(n / 30.4)} months`;
  return <span className={`count-pill ${n <= 1 ? 'soon' : n >= 60 ? 'far' : ''}`}>{text}</span>;
}

/** Something could not be fetched: what, in plain words, and a way to try again. */
export function Trouble({ children, onRetry }: { children: string; onRetry?: () => void }) {
  return (
    <div className="trouble" role="status">
      <span>{children}</span>
      {onRetry && <button type="button" className="btn sm" onClick={onRetry}>Try again</button>}
    </div>
  );
}

/** A page whose subject is gone (an old link, something deleted since): says so, and one way out. */
export function Gone({ children, to, back }: { children: string; to: string; back: string }) {
  return (
    <main className="page">
      <Link to={to} className="back-link">‹ {back}</Link>
      <div className="empty">
        <h2>{children}</h2>
        <Link className="btn primary" to={to}>{back}</Link>
      </div>
    </main>
  );
}
