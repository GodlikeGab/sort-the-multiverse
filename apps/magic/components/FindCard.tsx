import { useEffect, useRef, useState } from 'react';
import { api, DECISION_META, type Card, type Decision } from '../api';
import { CardModal, Modal } from './CardModal';
import { MoveButtons } from './Shared';

type Found = Awaited<ReturnType<typeof api.findCards>>;

/** Any card of the project by name: where it stands, and its decision changed in two taps. */
export function FindCard({ projectId, start = '', onChanged, onClose }: { projectId: number; start?: string; onChanged: () => void; onClose: () => void }) {
  const [q, setQ] = useState(start);
  const [r, setR] = useState<Found | null>(null);
  const [v, setV] = useState(0);
  const [open, setOpen] = useState<Card | null>(null);
  useEffect(() => {
    let alive = true;
    const t = window.setTimeout(() => { api.findCards(projectId, q).then((x) => alive && setR(x)).catch(() => {}); }, 160);
    return () => { alive = false; window.clearTimeout(t); };
  }, [q, v, projectId]);
  // Asked for by name (the quick menu): that card opens at once, the list stays behind it.
  const first = useRef(start);
  useEffect(() => {
    const hit = first.current && r?.found.find((x) => x.card.name === first.current);
    if (hit) { first.current = ''; setOpen(hit.card); }
  }, [r]);
  const at = open && r?.found.find((x) => x.card.id === open.id);
  const move = (id: string, d: Decision) => { void api.swipe(projectId, id, d).then(() => { setOpen(null); setV((n) => n + 1); onChanged(); }); };
  if (open) {
    return (
      <CardModal card={open} onClose={() => setOpen(null)}
        actions={at?.here ? <MoveButtons current={at.d ?? 'undecided'} onMove={(d) => move(open.id, d)} /> : undefined} />
    );
  }
  return (
    <Modal onClose={onClose} narrow>
      <div className="find-card">
        <h2>Find a card</h2>
        <input className="input" type="search" value={q} autoFocus={!start} placeholder="Card name" aria-label="Card name" onChange={(e) => setQ(e.target.value)} />
        <div className="find-list">
          {r?.found.map(({ card, d, round, here }) => (
            <button key={card.id} type="button" className="find-row" onClick={() => setOpen(card)}>
              {card.images.normal ? <img src={card.images.normal} alt="" /> : <span className="find-blank" />}
              <span><strong>{card.name}</strong><span className="small muted">{card.typeLine}</span></span>
              <em className={d ?? 'open'}>{!here ? `Cut in round ${round}` : d ? DECISION_META[d].label : 'Not yet'}</em>
            </button>
          ))}
          {r && q.trim().length > 1 && !r.found.length && <p className="muted mid-line">No card by that name in this project.</p>}
          {r && r.total > r.found.length && <p className="small muted mid-line">{r.total - r.found.length} more: keep typing.</p>}
        </div>
      </div>
    </Modal>
  );
}
