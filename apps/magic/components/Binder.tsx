import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { api, type Card } from '../api';
import { CATEGORIES, categoryOf } from '../cards';
import { CardModal, Modal } from './CardModal';
import { MoveButtons } from './Shared';

const POCKETS = 9;

/**
 * The pages of a ring binder: a swipe turns them over about their rings. The row that scrolls is empty;
 * the pages stay in view above it, and `--p` is how far each one has been turned (0 lies open, 1 is gone).
 */
function Leaves({ pages, deal }: { pages: ReactNode[]; deal?: unknown }) {
  const row = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const n = pages.length;
  const lay = () => {
    const el = row.current;
    if (!el || !stage.current) return;
    const x = el.scrollLeft / Math.max(1, stage.current.clientWidth);
    for (const k of stage.current.children) (k as HTMLElement).style.setProperty('--p', Math.max(0, Math.min(1, x - Number((k as HTMLElement).dataset.i))).toFixed(4));
    setAt(Math.max(0, Math.min(n - 1, Math.round(x))));
  };
  useLayoutEffect(() => { row.current?.scrollTo({ left: 0 }); lay(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [deal]);
  useLayoutEffect(lay);
  const go = (i: number) => row.current?.scrollTo({ left: i * (stage.current?.clientWidth ?? 0), behavior: 'smooth' });
  return (
    <>
      <div className="leaves" style={{ '--left': Math.min(6, n - 1 - at) } as CSSProperties}>
        <div className="lv-row" ref={row} role="group" aria-label="Pages" onScroll={lay}>
          <div className="lv-run" style={{ width: `${n * 100}%` }}>
            <div className="lv-stage" ref={stage} style={{ width: `${100 / n}%` }}>
              {pages.map((p, i) => Math.abs(i - at) <= 1 && <div key={i} className="leaf" data-i={i} inert={i !== at} style={{ zIndex: n - i }}>{p}</div>)}
            </div>
            {pages.map((_, i) => <i key={i} className="lv-stop" style={{ left: `${(i * 100) / n}%`, width: `${100 / n}%` }} />)}
          </div>
        </div>
        <span className="lv-rings" aria-hidden><i /><i /><i /></span>
      </div>
      {n > 1 && (
        <div className="flick-dots">
          {pages.map((_, i) => <button key={i} type="button" className={i === at ? 'on' : ''} aria-label={`Page ${i + 1} of ${n}`} onClick={() => go(i)}><i /></button>)}
        </div>
      )}
    </>
  );
}

/** The kept cards in a binder (December 2026): nine whole cards to a page, by type, then by name. */
export function Binder({ projectId, onChanged, onClose }: { projectId: number; onChanged: () => void; onClose: () => void }) {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [leader, setLeader] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [open, setOpen] = useState<Card | null>(null);
  const load = useCallback(() => { api.deckCards(projectId).then((d) => { setCards(d.cards); setLeader(d.commanderId); }).catch(() => setCards([])); }, [projectId]);
  useEffect(load, [load]);
  const types = CATEGORIES.filter((c) => cards?.some((x) => categoryOf(x.typeLine) === c));
  const shown = (cards ?? []).filter((c) => !type || categoryOf(c.typeLine) === type);
  const pages = Array.from({ length: Math.ceil(shown.length / POCKETS) }, (_, i) => shown.slice(i * POCKETS, i * POCKETS + POCKETS));
  return (
    <>
      <Modal onClose={onClose}>
        <div className="binder">
          <h2>Binder</h2>
          <p className="mid-line small muted">{cards ? `${shown.length} card${shown.length === 1 ? '' : 's'}${pages.length > 1 ? `, ${pages.length} pages` : ''}` : ' '}</p>
          {types.length > 1 && <div className="chip-scroll no-drag">
            <button type="button" className={`chip ${!type ? 'on' : ''}`} onClick={() => setType(null)}>All</button>
            {types.map((t) => <button key={t} type="button" className={`chip ${type === t ? 'on' : ''}`} onClick={() => setType(type === t ? null : t)}>{t}</button>)}
          </div>}
          {!cards ? <div className="spinner" /> : !cards.length ? <p className="muted mid-line none">Nothing kept yet</p> : (
            <Leaves deal={type} pages={pages.map((p, i) => (
                <div key={i} className="binder-page">
                  {Array.from({ length: POCKETS }, (_, k) => p[k] ? (
                    <button key={k} type="button" className="binder-slot" aria-label={p[k].name} onClick={() => setOpen(p[k])}>
                      {p[k].images.normal ? <img src={p[k].images.normal!} alt="" loading="lazy" /> : <span className="plain-card">{p[k].name}</span>}
                    </button>
                  ) : <span key={k} className="binder-slot gap" aria-hidden />)}
                </div>
              ))} />
          )}
        </div>
      </Modal>
      {open && <CardModal card={open} onClose={() => setOpen(null)}
        actions={open.id === leader ? undefined : <MoveButtons current="keep" onMove={(d) => { void api.swipe(projectId, open.id, d).then(() => { setOpen(null); load(); onChanged(); }).catch(() => setOpen(null)); }} />} />}
    </>
  );
}
