import { useEffect, useState, type ReactNode } from 'react';
import { Crown } from '../../../shared/Crown';
import { Modal } from '../../../shared/Modal';
import { askText } from '../../../shared/say';
import { Solid, Turnable } from '../../../shared/Solid';
import { api, type Card, type CardFace, type Decision } from '../api';
import { ManaCost, OracleText } from './Mana';

export function CardImage({ card, back, size = 'normal', fly }: { card: Card; back?: boolean; size?: 'normal' | 'large'; fly?: boolean }) {
  const src = back ? card.backImages?.[size] ?? card.backImages?.normal : card.images[size] ?? card.images.normal;
  if (!src) {
    const bare = !card.typeLine && !card.oracleText; // only its name is here
    return (
      <div className={`card-img fallback-card ${bare ? 'bare' : ''}`}>
        <strong>{card.name}</strong>
        {bare ? card.waiting && <span>The card comes when you’re online</span> : <><span>{card.typeLine}</span><p>{card.oracleText}</p></>}
      </div>
    );
  }
  return <img className="card-img" src={src} alt={card.name} draggable={false} data-fly={fly && !back ? '' : undefined} />;
}

/** One face written out the way a card is: name and cost, type, rules, and the corner figures. */
function Face({ f }: { f: CardFace }) {
  const pt = f.power != null && f.toughness != null ? `${f.power}/${f.toughness}` : f.loyalty != null ? `Loyalty ${f.loyalty}` : null;
  return (
    <article className="oracle">
      <header><h2>{f.name}</h2><ManaCost cost={f.manaCost} /></header>
      <p className="type-line">{f.typeLine}</p>
      {f.oracleText && <div className="rules">{f.oracleText.split('\n').map((t, i) => <p key={i}><OracleText text={t} /></p>)}</div>}
      {pt && <b className="pt">{pt}</b>}
    </article>
  );
}

/** A note you wrote on a card, where there is one: a tap changes it or takes it away. */
function CardNote({ pid, card, onChanged }: { pid: number | string; card: Card; onChanged?: (note: string) => void }) {
  const [note, setNote] = useState(card.note ?? '');
  useEffect(() => { let alive = true; void api.notes(pid).then((n) => alive && setNote(n[card.id] ?? '')).catch(() => {}); return () => { alive = false; }; }, [pid, card.id]);
  if (!note) return null;
  const write = async () => {
    const t = await askText('Change the note', { label: 'Note', value: note, yes: 'Save', body: 'Leave it empty to remove it.' });
    if (t === null) return;
    const all = await api.setNote(pid, card.id, t);
    setNote(all[card.id] ?? '');
    onChanged?.(all[card.id] ?? '');
  };
  return <button type="button" className="card-note" onClick={() => void write()} aria-label={`Your note: ${note}. Change it`}><i className="ink" data-ico="note" /><span>{note}</span></button>;
}

/** A card, large and in your hand: drag it round or tap it to see its other side; under it what it says, written out. Price and popularity are left out on purpose. */
export function CardModal({ card, onClose, actions, pid, foil, image, onNote }: { card: Card; onClose: () => void; actions?: ReactNode; pid?: number | string; foil?: boolean; /** Another printing's picture. */ image?: string | null; onNote?: (note: string) => void }) {
  const [back, setBack] = useState(false);
  const light = image ?? card.images.normal;
  return (
    <Modal onClose={onClose}>
      <div className="card-sheet">
        <div className="sheet-hero card-hero">
          {light && <span className="sheet-light" style={{ backgroundImage: `url("${light}")` }} aria-hidden />}
          <Turnable label={card.backImages ? 'the card’s other side' : 'the back of the card'} turned={back} onTurn={setBack}>
            <Solid className="held-card" sides={{
              front: <span className="hc-front">{image ? <img className="card-img" src={image} alt={card.name} data-fly draggable={false} /> : <CardImage card={card} size="large" fly />}{foil && <i className="foil-run" />}</span>,
              back: card.backImages ? <CardImage card={card} back size="large" /> : <b className="card-back" />, left: <i />, right: <i />,
            }} />
          </Turnable>
          {card.backImages && <button type="button" className="btn sm" onClick={() => setBack((b) => !b)}><i className="ink" data-ico="refresh" aria-hidden />{back ? 'See the front' : 'See the back'}</button>}
          <Crown pic={light && <img src={light} alt="" />} name={card.name} />
        </div>
        {actions}
        {(card.faces?.length ? card.faces : card.typeLine ? [card] : []).map((f: CardFace, i) => <Face key={i} f={f} />)}
        {pid != null && <CardNote key={card.id} pid={pid} card={card} onChanged={onNote} />}
        {card.scryfallUri && <a className="btn ghost" href={card.scryfallUri} target="_blank" rel="noreferrer">Open on Scryfall</a>}
      </div>
    </Modal>
  );
}

/** A card in a wall of them. `badge` says where it stands, `kind` in which colour. */
export function CardTile({ card, onClick, badge, kind }: { card: Card; onClick: () => void; badge?: string; kind?: Decision }) {
  return (
    <button type="button" className="tile" onClick={onClick} aria-label={badge ? `${card.name}, ${badge.toLowerCase()}` : card.name}>
      {card.images.normal ? <img src={card.images.normal} alt="" loading="lazy" /> : <span className="plain-card">{card.name}</span>}
      {badge && <span className={`badge ${kind ?? ''}`}>{badge}</span>}
    </button>
  );
}
