import { useCallback, useEffect, useState } from 'react';
import { api, DECISION_META, type Card } from '../api';
import { CardModal, Modal } from './CardModal';
import { MoveButtons } from './Shared';

type Row = Awaited<ReturnType<typeof api.recentDecisions>>[number];

/** The last cards decided this round, newest first, each one tap from changing (December 2026). */
export function Recent({ projectId, onChanged, onClose }: { projectId: number; onChanged: () => void; onClose: () => void }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [open, setOpen] = useState<Card | null>(null);
  const load = useCallback(() => { api.recentDecisions(projectId).then(setRows).catch(() => setRows([])); }, [projectId]);
  useEffect(load, [load]);
  const at = rows?.find((r) => r.card.id === open?.id);
  return (
    <>
      <Modal onClose={onClose} narrow>
        <div className="find-card">
          <h2>Last decisions</h2>
          {!rows ? <div className="spinner" /> : !rows.length ? <p className="muted mid-line none">Nothing decided this round yet</p> : (
            <div className="recent-grid">
              {rows.map(({ card, d }) => (
                <button key={card.id} type="button" className="recent-row" aria-label={`${card.name}, ${DECISION_META[d].label}`} onClick={() => setOpen(card)}>
                  {card.images.normal ? <img src={card.images.normal} alt="" loading="lazy" /> : <span className="plain-card">{card.name}</span>}
                  <em className={`verdict ${d}`}>{DECISION_META[d].label}</em>
                </button>
              ))}
            </div>
          )}
        </div>
      </Modal>
      {open && <CardModal card={open} onClose={() => setOpen(null)}
        actions={at && <MoveButtons current={at.d} onMove={(d) => { void api.swipe(projectId, open.id, d).then(() => { setOpen(null); load(); onChanged(); }).catch(() => setOpen(null)); }} />} />}
    </>
  );
}
