import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { projectThumb, type Project } from '../api';
import { Ring } from './Mold';

/**
 * A round button. A ring in it is lit as far as `lit` says (0 to 1), and always counts something.
 */
export function Disc({ to, state, href, onClick, ico, sign, name, say, lit = 0, big, tone = '', disabled }: {
  to?: string; state?: unknown; /** A page beside this app. */ href?: string; onClick?: () => void; ico?: string; /** A letter in place of a drawing. */ sign?: ReactNode; name: string; /** What it is, in full, for those who hear it. */ say?: string; lit?: number; big?: boolean; tone?: string; disabled?: boolean;
}) {
  const inside = <><span className="disc-room"><span className="disc-stone">{lit > 0 && !big && <Ring p={lit} />}{sign ? <em aria-hidden>{sign}</em> : <i className="ink" data-ico={ico} aria-hidden />}</span></span><b>{name}</b></>;
  const how = { className: `disc ${big ? 'big' : ''} ${tone}`, 'aria-label': say };
  if (href) return <a href={href} {...how}>{inside}</a>;
  return to && !disabled ? <Link to={to} state={state} onClick={onClick} {...how}>{inside}</Link> : <button type="button" onClick={onClick} disabled={disabled} {...how}>{inside}</button>;
}

/**
 * The ways on from a project: what comes next across the page, and under it two quiet ones, the daily
 * shuffle and whatever the page gives (`third`). Once the deck is finished, the next is the deck, and its
 * printings take the place of the shuffle.
 */
export function Ways({ p, third }: { p: Project; third: ReactNode }) {
  const s = p.state!, at = `/magic/projects/${p.id}`, base = `${at}/swipe`;
  const open = s.session && s.session.done && s.session.done < s.session.size ? s.session : null;
  const finished = s.complete && !s.remaining;
  const [to, next, full] = s.remaining ? [base, s.reviewed ? 'Continue' : 'Start', 'in order']
    : s.maybe ? [base, `Settle ${s.maybe === 1 ? 'the maybe' : `the ${s.maybe} maybes`}`]
      : finished ? [at, 'The deck'] : [base, `Finish temper ${s.round}`];
  return (
    <div className="ways">
      <Link className="btn primary" to={to} aria-label={full && `${next} ${full}`}>{next}</Link>
      <div className="ways-two">
        {finished ? <Quiet to={`${at}/printings`} ico="cards">Printings</Quiet>
          : <Quiet to={`${base}?mode=shuffle`} ico="shuffle" disabled={!s.remaining}>Shuffle{open && <small>{open.done} of {open.size}</small>}</Quiet>}
        {third}
      </div>
    </div>
  );
}
/** A quiet way on, under the one that leads. */
export function Quiet({ to, onClick, ico, say, disabled, children }: { to?: string; onClick?: () => void; ico: string; say?: string; disabled?: boolean; children: ReactNode }) {
  const inside = <><i className="ink" data-ico={ico} aria-hidden />{children}</>;
  return to && !disabled ? <Link to={to} onClick={onClick} aria-label={say}>{inside}</Link> : <button type="button" onClick={onClick} disabled={disabled} aria-label={say}>{inside}</button>;
}

/** A deck small enough for a row: its card, and a line under it, hot as far as it has come. */
export const RowCard = ({ art, p }: { art: string | null; /** 0 to 1; without it there is no line. */ p?: number }) => (
  <span className={`row-stone ${p === undefined ? 'still' : ''}`} aria-hidden>{art ? <img src={art} alt="" loading="lazy" /> : <span className="thumb-empty" />}{p !== undefined && <i style={{ '--p': p.toFixed(3) } as CSSProperties} />}</span>
);
/** A project, as far as its round is decided. */
export const RowStone = ({ p }: { p: Project }) => <RowCard art={projectThumb(p)} p={p.state ? p.state.reviewed / Math.max(1, p.state.total) : 0} />;
