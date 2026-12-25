import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, DECISION_META, type Card, type Decision } from '../api';
import { CardModal, Modal } from './CardModal';
import { MoveButtons, moveCard } from './Shared';

type Found = { total: number; open?: number; found: { card: Card; d: Decision | null; round: number; here: boolean }[] };

/**
 * Any card of the project, by its name or by the words on it: where it stands, its decision changed
 * in two taps. Cards that share some words can also be swiped together ("landfall", "draw a card").
 */
export function FindCard({ projectId, start = '', onChanged, onClose }: { projectId: number; start?: string; onChanged: () => void; onClose: () => void }) {
  const nav = useNavigate();
  const [by, setBy] = useState<'name' | 'text'>('name');
  const [q, setQ] = useState(start);
  const [r, setR] = useState<Found | null>(null);
  const [v, setV] = useState(0);
  const [open, setOpen] = useState<Card | null>(null);
  useEffect(() => {
    let alive = true;
    const t = window.setTimeout(() => { (by === 'name' ? api.findCards(projectId, q) : api.textCards(projectId, q)).then((x) => alive && setR(x)).catch(() => {}); }, by === 'name' ? 160 : 260);
    return () => { alive = false; window.clearTimeout(t); };
  }, [q, v, by, projectId]);
  // Asked for by name (the quick menu): that card opens at once, the list stays behind it.
  const first = useRef(start);
  useEffect(() => {
    const hit = first.current && r?.found.find((x) => x.card.name === first.current);
    if (hit) { first.current = ''; setOpen(hit.card); }
  }, [r]);
  const at = open && r?.found.find((x) => x.card.id === open.id);
  const move = async (c: Card, d: Decision) => {
    await moveCard(projectId, c, d, () => { setV((n) => n + 1); onChanged(); });
    setOpen(null);
  };
  const typed = q.trim().length > 1;
  return (
    <>
      <Modal onClose={onClose} narrow>
        <div className="find-card">
          <h2>Find a card</h2>
          <div className="seg" role="group" aria-label="Look in">
            <button type="button" className={by === 'name' ? 'on' : ''} aria-pressed={by === 'name'} onClick={() => { setR(null); setBy('name'); }}>Name</button>
            <button type="button" className={by === 'text' ? 'on' : ''} aria-pressed={by === 'text'} onClick={() => { setR(null); setBy('text'); }}>Words on it</button>
          </div>
          <label className="quick-find"><i className="ink" data-ico="search" aria-hidden /><input className="input" type="search" value={q} autoFocus={!start} placeholder={by === 'name' ? 'Card name' : 'landfall, “draw a card”, elf…'} aria-label={by === 'name' ? 'Card name' : 'Words on the card'} autoCorrect="off" enterKeyHint="search" onChange={(e) => setQ(e.target.value)} /></label>
          {by === 'text' && typed && !!r?.total && (
            <div className="find-sum">
              <p><b>{r.total.toLocaleString()}</b> <span className="muted">card{r.total === 1 ? '' : 's'} this round{r.open ? `, ${r.open.toLocaleString()} to decide` : ''}</span></p>
              {!!r.open && <button type="button" className="btn primary no-ico" onClick={() => nav(`/magic/projects/${projectId}/swipe?words=${encodeURIComponent(q.trim())}`)}>Swipe these {r.open.toLocaleString()}</button>}
            </div>
          )}
          <div className="find-list">
            {r?.found.map(({ card, d, round, here }) => (
              <button key={card.id} type="button" className="find-row" onClick={() => setOpen(card)}>
                {card.images.normal ? <img src={card.images.normal} alt="" loading="lazy" /> : <span className="card-back" />}
                <span><strong>{card.name}</strong><span className="small muted">{card.typeLine}</span></span>
                <em className={`verdict ${d ?? ''}`}>{!here ? `Cut in round ${round}` : d ? DECISION_META[d].label : 'To decide'}</em>
              </button>
            ))}
            {r && typed && !r.found.length && <p className="muted mid-line none">{by === 'name' ? 'No card by that name in this project' : 'No card with those words this round'}</p>}
            {r && r.total > r.found.length && <p className="small muted mid-line">{(r.total - r.found.length).toLocaleString()} more{by === 'name' ? ', keep typing to narrow it down' : ''}</p>}
          </div>
        </div>
      </Modal>
      {open && (
        <CardModal card={open} pid={projectId} onClose={() => setOpen(null)}
          actions={at?.here ? <MoveButtons current={at.d ?? 'undecided'} onMove={(d) => void move(open, d)} /> : undefined} />
      )}
    </>
  );
}
