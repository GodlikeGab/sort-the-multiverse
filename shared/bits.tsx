/** Small pieces every app shows the same way (sixteenth pass, December 2026). */
import { Component, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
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

/** Tries again by itself when the connection is back, and when the app is. */
export function useHeal(again?: () => void) {
  const now = useRef(again);
  now.current = again;
  useEffect(() => {
    const on = () => { if (navigator.onLine && document.visibilityState === 'visible') now.current?.(); };
    window.addEventListener('online', on); document.addEventListener('visibilitychange', on);
    return () => { window.removeEventListener('online', on); document.removeEventListener('visibilitychange', on); };
  }, []);
}
/** Something could not be fetched: what, in plain words, and a way to try again. */
export function Trouble({ children, onRetry }: { children: string; onRetry?: () => void }) {
  useHeal(onRetry);
  return (
    <div className="trouble" role="status">
      <span>{children}</span>
      {onRetry && <button type="button" className="btn sm" onClick={onRetry}>Try again</button>}
    </div>
  );
}

/**
 * Nothing here yet, where a page or a tab would otherwise be blank: what is missing as an icon on
 * glass, one line, a second one when it helps, and at most one thing to do (`children`).
 */
export function Empty({ ico, title, text, children }: { ico: string; title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <i className="empty-ico" aria-hidden><i className="ink" data-ico={ico} /></i>
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

/** Nothing in this one part of a page: a quiet line in the middle. */
export const None = ({ ico = 'inbox', children }: { ico?: string; children: ReactNode }) => <p className="nothing"><i className="ink" data-ico={ico} aria-hidden /><span>{children}</span></p>;

/** A page whose subject is gone (an old link, something deleted since): says so, and one way out. */
export function Gone({ children, to, back, ico = 'search' }: { children: string; to: string; back: string; ico?: string }) {
  return (
    <main className="page">
      <Link to={to} className="back-link">‹ {back}</Link>
      <Empty ico={ico} title={children}><Link className="btn primary" to={to}>{back}</Link></Empty>
    </main>
  );
}

/**
 * What goes wrong inside stays inside. A page or a sheet that trips (an answer from the internet in a shape
 * nobody expected) says so in its own place, and the rest of the app goes on; without this, one such fault
 * leaves the whole screen black. Another page (`at`) starts anew by itself.
 */
export class Guard extends Component<{ of: 'app' | 'page' | 'sheet'; at?: string; children: ReactNode }, { fault: string | null; at?: string }> {
  state = { fault: null as string | null, at: this.props.at };
  static getDerivedStateFromError(e: unknown) { return { fault: e instanceof Error ? `${e.name}: ${e.message}` : String(e) }; }
  static getDerivedStateFromProps(p: { at?: string }, s: { at?: string }) { return p.at === s.at ? null : { fault: null, at: p.at }; }
  render() {
    const { of, children } = this.props, { fault } = this.state;
    if (fault == null) return children;
    const again = () => { if (of === 'sheet') this.setState({ fault: null }); else location.reload(); };
    const said = (
      <Empty ico="refresh" title={of === 'app' ? 'The app did not open' : 'This did not open'} text="Nothing you saved is lost. If it stays this way, a picture of this screen helps to mend it.">
        <button type="button" className="btn primary" onClick={again}>Try again</button>
        <small className="fault">{fault}</small>
      </Empty>
    );
    return of === 'sheet' ? said : <main className="page">{said}</main>;
  }
}
