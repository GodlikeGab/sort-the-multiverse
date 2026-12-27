import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { projectThumb, type Project } from '../api';
import { Marks } from './TableTop';

/**
 * A round button: the stone table, small. Its ring of marks is lit as far as `lit` says (0 to 1), and
 * always counts something: today's cards on the way in, the ones dealt on the shuffle.
 */
export function Disc({ to, state, href, onClick, ico, sign, name, say, lit = 0, big, tone = '', disabled }: {
  to?: string; state?: unknown; /** A page beside this app. */ href?: string; onClick?: () => void; ico?: string; /** A letter in place of a drawing. */ sign?: ReactNode; name: string; /** What it is, in full, for those who hear it. */ say?: string; lit?: number; big?: boolean; tone?: string; disabled?: boolean;
}) {
  const inside = <><span className="disc-room"><span className="disc-stone"><Marks p={lit} n={big ? 50 : 40} thick={big ? 8 : 10} />{sign ? <em aria-hidden>{sign}</em> : <i className="ink" data-ico={ico} aria-hidden />}</span></span><b>{name}</b></>;
  const how = { className: `disc ${big ? 'big' : ''} ${tone}`, 'aria-label': say };
  if (href) return <a href={href} {...how}>{inside}</a>;
  return to && !disabled ? <Link to={to} state={state} onClick={onClick} {...how}>{inside}</Link> : <button type="button" onClick={onClick} disabled={disabled} {...how}>{inside}</button>;
}

/**
 * The ways into a project, on the centre line: on with the round in the middle, the daily shuffle on its
 * left, and on its right whatever the page gives (`third`). The middle one always says what comes next;
 * once the deck is finished, that is the deck, and its printings take the place of the shuffle.
 */
export function Ways({ p, third }: { p: Project; third: ReactNode }) {
  const s = p.state!, at = `/magic/projects/${p.id}`, base = `${at}/swipe`;
  const today = p.dailyGoal ? Math.min(1, s.today.n / Math.max(1, s.today.goal)) : 0;
  const open = s.session && s.session.done && s.session.done < s.session.size ? s.session : null;
  const finished = s.complete && !s.remaining;
  return (
    <div className="discs">
      {finished ? <Disc to={`${at}/printings`} ico="cards" name="Printings" />
        : <Disc to={`${base}?mode=shuffle`} ico="shuffle" name="Shuffle" say={`Daily shuffle${open ? `, ${open.done} of ${open.size}` : ''}`} lit={open ? open.done / open.size : 0} disabled={!s.remaining} />}
      {s.remaining ? <Disc big to={base} ico="play" name={s.reviewed ? 'Continue' : 'Start'} say={`${s.reviewed ? 'Continue' : 'Start'} in order`} lit={today} tone={p.dailyGoal && s.today.done ? 'done' : ''} />
        : s.maybe ? <Disc big to={base} sign="?" name="The maybes" say={`Settle the ${s.maybe} maybe${s.maybe === 1 ? '' : 's'}`} lit={1} tone="maybes" />
          : finished ? <Disc big to={at} ico="check" name="The deck" lit={1} tone="done" />
            : <Disc big to={base} ico="check" name={`Finish temper ${s.round}`} lit={1} tone="done" />}
      {third}
    </div>
  );
}

/** A project small enough for a row: its card in the same stone, the ring lit as far as its round is decided. */
export function RowStone({ p }: { p: Project }) {
  const s = p.state, art = projectThumb(p);
  return <span className={`row-stone ${s?.complete && !s.remaining ? 'done' : ''}`} aria-hidden><Marks p={s ? s.reviewed / Math.max(1, s.total) : 0} n={40} thick={10} />{art ? <img src={art} alt="" loading="lazy" /> : <span className="thumb-empty" />}</span>;
}
