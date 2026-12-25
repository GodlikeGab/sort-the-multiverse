import { useCallback, useEffect, useState } from 'react';
import { Flick } from '../../../shared/Flick';
import { api, type Card } from '../api';
import { CATEGORIES, categoryOf } from '../cards';
import { CardModal, Modal } from './CardModal';
import { MoveButtons } from './Shared';

const POCKETS = 9;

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
            <Flick label="Page" deal={type}>
              {pages.map((p, i) => (
                <div key={i} className="binder-page">
                  {Array.from({ length: POCKETS }, (_, k) => p[k] ? (
                    <button key={k} type="button" className="binder-slot" aria-label={p[k].name} onClick={() => setOpen(p[k])}>
                      {p[k].images.normal ? <img src={p[k].images.normal!} alt="" loading="lazy" /> : <span className="plain-card">{p[k].name}</span>}
                    </button>
                  ) : <span key={k} className="binder-slot gap" aria-hidden />)}
                </div>
              ))}
            </Flick>
          )}
        </div>
      </Modal>
      {open && <CardModal card={open} onClose={() => setOpen(null)}
        actions={open.id === leader ? undefined : <MoveButtons current="keep" onMove={(d) => { void api.swipe(projectId, open.id, d).then(() => { setOpen(null); load(); onChanged(); }).catch(() => setOpen(null)); }} />} />}
    </>
  );
}
