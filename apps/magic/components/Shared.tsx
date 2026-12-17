import { Link } from 'react-router-dom';
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, DECISION_META, type Card, type Decision, type ProjectState } from '../api';
import { categoryOf } from '../cards';
import { copyText, useDebounced } from '../../../shared/hooks';
import { download, GOAL_FROM } from '../store';
import { CardModal, CardTile } from './CardModal';

/** Buttons that move a reviewed card to another list. */
export function MoveButtons({ current, onMove }: { current: string; onMove: (d: Decision) => void }) {
  return (
    <div className="stack" style={{ gap: 8 }}>
      <span className="label">Move to</span>
      <div className="row">
        {(['keep', 'maybe', 'cut'] as Decision[]).filter((d) => d !== current).map((d) => (
          <button key={d} className={`btn tint ${d}`} onClick={() => onMove(d)}>{DECISION_META[d].label}</button>
        ))}
      </div>
    </div>
  );
}

/**
 * One list of a round (keep / cut / maybe / bad), grouped by card type and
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
      {total === 0 && <p className="muted">{q ? 'No card with that name in this list.' : 'No cards in this list.'}</p>}
      <div className="grid">
        {cards.map((c, i) => {
          const cat = categoryOf(c.typeLine);
          const first = i === 0 || categoryOf(cards[i - 1].typeLine) !== cat;
          return (
            <Fragment key={c.id}>
              {first && <h3 className="group-head">{cat}</h3>}
              <CardTile card={c} onClick={() => setOpen(c)} />
            </Fragment>
          );
        })}
      </div>
      {busy && <div className="spinner" />}
      {!busy && total != null && cards.length < total && (
        <div className="row center" style={{ marginTop: 16 }}>
          <button className="btn" onClick={more}>Load more ({(total - cards.length).toLocaleString()} left)</button>
        </div>
      )}
      {open && (
        <CardModal card={open} onClose={() => setOpen(null)} actions={action?.(open, () => setOpen(null))} />
      )}
    </>
  );
}

/**
 * The daily goal: a check for each day of this week (Monday first) it was met, and today's
 * progress. Days without one are simply empty (no streak counter).
 */
export function DailyStrip({ s }: { s: ProjectState }) {
  const n = new Date();
  const today = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
  const letter = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: 'narrow' });
  return (
    <div className="daily">
      <div className="daily-days" aria-label={`Daily goal met on ${s.week.filter((w) => w.done).length} days this week`}>
        {s.week.map((w) => (
          <span key={w.date} className={`daily-day ${w.done ? 'done' : ''} ${w.date === today ? 'today' : ''} ${w.date > today || w.date < GOAL_FROM ? 'later' : ''}`}>
            <span className="dot">{w.done ? '✓' : ''}</span>
            <span className="wd">{letter(w.date)}</span>
          </span>
        ))}
      </div>
      <span className={`daily-today ${s.today.done ? 'done' : ''}`}>
        {s.today.done ? '✓ Daily goal done' : `Today ${s.today.n}/${s.today.goal}`}
      </span>
      {today < GOAL_FROM && <span className="small muted">Goal days count from Monday, January 4</span>}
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
    return <Link className="btn primary" to={base}>{s.maybe > 0 ? 'Resolve maybes' : 'Round summary'}</Link>;
  }
  const open = s.session && s.session.done < s.session.size ? s.session : null;
  return (
    <>
      <Link className="btn primary" to={base}>{s.reviewed ? 'Continue in order' : 'Start in order'}</Link>
      <Link className="btn shuffle-btn" to={`${base}?mode=shuffle`}>
        {open ? `Resume shuffle · ${open.done}/${open.size}` : 'Daily shuffle'}
      </Link>
    </>
  );
}

/** Numbers about the kept cards: how many, lands, and counts by card type. */
export function DeckStats({ projectId, version }: { projectId: number | string; version: unknown }) {
  const [d, setD] = useState<Awaited<ReturnType<typeof api.deckStats>> | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.deckStats(projectId).then((x) => !cancelled && setD(x)).catch(() => {});
    return () => { cancelled = true; };
  }, [projectId, version]);

  if (!d) return null;
  if (!d.count) return <p className="muted" style={{ margin: 0 }}>Nothing kept yet this round.</p>;
  const maxType = Math.max(1, ...d.byType.map((t) => t.count));
  return (
    <div className="stack">
      <div className="stat-tiles">
        <div className="stat-tile"><span className="big">{d.count.toLocaleString()}</span><span className="cap">kept cards</span></div>
        <div className="stat-tile"><span className="big">{d.lands}</span><span className="cap">lands kept</span></div>
      </div>

      <div>
        <div className="label" style={{ marginBottom: 8 }}>By card type</div>
        <div className="type-rows">
          {d.byType.map((t) => (
            <Fragment key={t.type}>
              <span>{t.type}</span>
              <span className="track"><span className="fill" style={{ width: `${(t.count / maxType) * 100}%` }} /></span>
              <span className="v">{t.count}</span>
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

/** ManaBox-style decklist with download and copy buttons. `version` reloads it. */
export function ExportBox({ projectId, version }: { projectId: number | string; version: unknown }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof api.exportDeck>> | null>(null);
  const [copied, setCopied] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let cancelled = false;
    api.exportDeck(projectId).then((d) => !cancelled && setData(d)).catch(() => {});
    return () => { cancelled = true; };
  }, [projectId, version]);

  const copy = useCallback(async () => {
    if (!data) return;
    if (await copyText(data.text, area.current)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }, [data]);

  if (!data) return null;
  return (
    <div className="stack" style={{ gap: 10 }}>
      <span className="muted small">
        {data.count} card{data.count === 1 ? '' : 's'}
      </span>
      <div className="row">
        <button className="btn primary" disabled={!data.text}
          onClick={() => download(data.fileName, data.text, 'text/plain')}>
          Export to ManaBox (.txt)
        </button>
        <button className="btn" onClick={copy} disabled={!data.text}>{copied ? '✓ Copied' : 'Copy'}</button>
      </div>
      <textarea ref={area} className="input export" readOnly value={data.text} rows={Math.min(14, Math.max(4, data.text.split('\n').length))}
        placeholder="Nothing kept yet." onFocus={(e) => e.currentTarget.select()} />
    </div>
  );
}
