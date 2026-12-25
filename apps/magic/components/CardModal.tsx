import { useEffect, useState, type ReactNode } from 'react';
import { Trouble } from '../../../shared/bits';
import { Modal } from '../../../shared/Modal';
import { askText } from '../../../shared/say';
import { Tilt } from '../../../shared/Tilt';
import { api, type Card, type CardFace } from '../api';
import type { Word } from '../glossary';
import { rulings } from '../scryfall';
import { ManaCost, OracleText } from './Mana';
export { Modal };

export function CardImage({ card, back, size = 'normal', fly }: { card: Card; back?: boolean; size?: 'normal' | 'large'; fly?: boolean }) {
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
  return <img className="card-img" src={src} alt={card.name} draggable={false} data-fly={fly && !back ? '' : undefined} />;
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

/** The less common words on a card that it doesn't explain itself, in a sentence each. */
function CardWords({ card }: { card: Card }) {
  const [words, setWords] = useState<Word[]>([]);
  useEffect(() => {
    let alive = true;
    void import('../glossary').then((m) => alive && setWords(m.wordsOn(card))).catch(() => {});
    return () => { alive = false; };
  }, [card]);
  if (!words.length) return null;
  return (
    <details className="fold card-words">
      <summary>{words.length === 1 ? `What ${words[0].name.toLowerCase()} means` : 'Words on this card'}</summary>
      <div className="fold-body">
        {words.map((w) => <p key={w.name} className="word">{words.length > 1 && <strong>{w.name}</strong>}<span><OracleText text={w.text} /></span></p>)}
      </div>
    </details>
  );
}

/** Your own note on a card of a project: a line to find again the next time the card comes up. */
export function CardNote({ pid, card, onChanged }: { pid: number | string; card: Card; onChanged?: (note: string) => void }) {
  const [note, setNote] = useState(card.note ?? '');
  useEffect(() => { let alive = true; void api.notes(pid).then((n) => alive && setNote(n[card.id] ?? '')).catch(() => {}); return () => { alive = false; }; }, [pid, card.id]);
  const write = async () => {
    const t = await askText(note ? 'Change the note' : 'Note on this card', { label: 'Note', value: note, yes: 'Save', body: note ? 'Leave it empty to remove it.' : undefined });
    if (t === null) return;
    const all = await api.setNote(pid, card.id, t);
    setNote(all[card.id] ?? '');
    onChanged?.(all[card.id] ?? '');
  };
  return note
    ? <button type="button" className="card-note" onClick={() => void write()} aria-label={`Your note: ${note}. Change it`}><i className="ink" data-ico="note" /><span>{note}</span></button>
    : <button type="button" className="btn wide-btn" onClick={() => void write()}>Add a note</button>;
}

/** Oracle text for a card. Price and popularity are left out on purpose. */
export function CardDetails({ card }: { card: Card }) {
  const faces: CardFace[] = card.faces?.length ? card.faces : [card];
  return (
    <>
      {faces.map((f, i) => <Face key={i} f={f} />)}
      <CardWords card={card} />
      <Rulings key={card.id} card={card} />
      {card.scryfallUri && (
        <a className="small" href={card.scryfallUri} target="_blank" rel="noreferrer">View on Scryfall ↗</a>
      )}
    </>
  );
}

/** A card, large: hold it to tip it. With `pid`, your note on it in that project. */
export function CardModal({ card, onClose, actions, pid, foil, image, onNote }: { card: Card; onClose: () => void; actions?: ReactNode; pid?: number | string; foil?: boolean; /** Another printing's picture. */ image?: string | null; onNote?: (note: string) => void }) {
  const [back, setBack] = useState(false);
  return (
    <Modal onClose={onClose}>
      <div className="stack sheet-hero card-hero" style={{ gap: 10 }}>
        {card.images.normal && <span className="sheet-light" style={{ backgroundImage: `url("${card.images.normal}")` }} aria-hidden />}
        <Tilt foil={foil}>{image && !back ? <img className="card-img" src={image} alt={card.name} data-fly draggable={false} /> : <CardImage card={card} back={back} size="large" fly />}</Tilt>
        {card.backImages && (
          <button className="btn sm" onClick={() => setBack((b) => !b)}>↻ Show {back ? 'front' : 'back'}</button>
        )}
      </div>
      <div className="details">
        <CardDetails card={card} />
        {pid != null && <CardNote key={card.id} pid={pid} card={card} onChanged={onNote} />}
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
