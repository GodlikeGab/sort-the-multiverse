import { useState, type ReactNode } from 'react';
import { Trouble } from '../../../shared/bits';
import type { Card, CardFace } from '../api';
import { rulings } from '../scryfall';
import { ManaCost, OracleText } from './Mana';

export function CardImage({ card, back, size = 'normal' }: { card: Card; back?: boolean; size?: 'normal' | 'large' }) {
  const src = back ? card.backImages?.[size] ?? card.backImages?.normal : card.images[size] ?? card.images.normal;
  if (!src) {
    return (
      <div className="card-img fallback-card">
        <strong>{card.name}</strong>
        <span className="muted small">{card.typeLine}</span>
        <span className="small" style={{ whiteSpace: 'pre-wrap' }}>{card.oracleText}</span>
      </div>
    );
  }
  return <img className="card-img" src={src} alt={card.name} draggable={false} />;
}

function Face({ f }: { f: CardFace }) {
  const pt =
    f.power != null && f.toughness != null ? `${f.power}/${f.toughness}`
    : f.loyalty != null ? `Loyalty ${f.loyalty}` : null;
  return (
    <div className="face stack" style={{ gap: 6 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2>{f.name}</h2>
        <ManaCost cost={f.manaCost} />
      </div>
      <div className="muted small">{f.typeLine}</div>
      {f.oracleText && <div style={{ whiteSpace: 'pre-wrap' }}><OracleText text={f.oracleText} /></div>}
      {pt && <div className="small" style={{ fontWeight: 650 }}>{pt}</div>}
    </div>
  );
}

/** The card's official rulings, read when the fold is opened. */
function Rulings({ card }: { card: Card }) {
  const [rows, setRows] = useState<{ date: string; text: string }[] | 'wait' | 'failed' | null>(null);
  if (!card.scryfallUri) return null;
  const read = () => { setRows('wait'); rulings(card).then(setRows).catch(() => setRows('failed')); };
  return (
    <details className="fold rulings" onToggle={(e) => { if (e.currentTarget.open && (rows === null || rows === 'failed')) read(); }}>
      <summary>Rulings</summary>
      <div className="fold-body">
        {rows === 'wait' || rows === null ? <span className="spinner" />
          : rows === 'failed' ? <Trouble onRetry={read}>The rulings aren’t loading right now.</Trouble>
          : !rows.length ? <p className="muted mid-line">No rulings for this card.</p>
          : rows.map((r, i) => <p key={i}><span className="rule"><OracleText text={r.text} /></span><span className="small muted">{new Date(`${r.date}T12:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span></p>)}
      </div>
    </details>
  );
}

/** Oracle text for a card. Price and popularity are left out on purpose. */
export function CardDetails({ card }: { card: Card }) {
  const faces: CardFace[] = card.faces?.length ? card.faces : [card];
  return (
    <>
      {faces.map((f, i) => <Face key={i} f={f} />)}
      <Rulings key={card.id} card={card} />
      {card.scryfallUri && (
        <a className="small" href={card.scryfallUri} target="_blank" rel="noreferrer">View on Scryfall ↗</a>
      )}
    </>
  );
}

import { Modal } from '../../../shared/Modal';
export { Modal };

export function CardModal({ card, onClose, actions }: { card: Card; onClose: () => void; actions?: ReactNode }) {
  const [back, setBack] = useState(false);
  return (
    <Modal onClose={onClose}>
      <div className="stack sheet-hero card-hero" style={{ gap: 10 }}>
        {card.images.normal && <span className="sheet-light" style={{ backgroundImage: `url("${card.images.normal}")` }} aria-hidden />}
        <CardImage card={card} back={back} size="large" />
        {card.backImages && (
          <button className="btn sm" onClick={() => setBack((b) => !b)}>↻ Show {back ? 'front' : 'back'}</button>
        )}
      </div>
      <div className="details">
        <CardDetails card={card} />
        {actions}
      </div>
    </Modal>
  );
}

export function CardTile({ card, onClick, badge }: { card: Card; onClick: () => void; badge?: ReactNode }) {
  return (
    <button className="tile" onClick={onClick} title={card.name}>
      {card.images.normal ? (
        <img src={card.images.normal} alt={card.name} loading="lazy" />
      ) : (
        <div className="fallback">{card.name}</div>
      )}
      {badge && <span className="badge">{badge}</span>}
    </button>
  );
}
