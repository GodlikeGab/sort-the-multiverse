/** Small pieces every app shows the same way (sixteenth pass, December 2026). */
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';

/**
 * What is on its way from the internet, as quiet shapes where it will stand, breathing one after the other:
 * a `list` (a round picture, two lines), `lines` (no picture), `news` (a picture at the end), `cards` and
 * `faces` (three to a row), a `text`, one `big` card. A quick answer shows none of it.
 */
export function Wait({ as = 'list', n = 6 }: { as?: 'list' | 'lines' | 'news' | 'cards' | 'faces' | 'text' | 'big'; n?: number }) {
  return <div className={`wait ${as}`} role="status" aria-label="Loading">{Array.from({ length: n }, (_, i) => <span key={i} style={{ '--i': i } as CSSProperties} aria-hidden><i /><b /><b /></span>)}</div>;
}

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

/** A time that is counting, in figures of equal width so that it does not tremble. */
export function Digits({ children }: { children: string }) {
  return (
    <span className="digits">
      <span className="sr-only">{children}</span>
      {[...children].map((c, i) => (/\d/.test(c) ? <i key={i} aria-hidden>{c}</i> : <span key={i} aria-hidden>{c}</span>))}
    </span>
  );
}

/** Something on or off: its name, the switch at the end, and the whole row to tap. */
export function Switch({ on, onChange, children, note }: { on: boolean; onChange: (v: boolean) => void; children: string; note?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="switch-row" onClick={() => onChange(!on)}>
      <span>{children}{note && <small>{note}</small>}</span>
      <i aria-hidden />
    </button>
  );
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
