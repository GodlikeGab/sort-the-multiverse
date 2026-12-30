import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Crown } from '../../../shared/Crown';
import { Modal } from '../../../shared/Modal';
import { askText } from '../../../shared/say';
import { Solid } from '../../../shared/Solid';
import { api, type Card, type CardFace, type Decision } from '../api';
import type { Printing } from '../scryfall';
import { ManaCost, OracleText } from './Mana';
import { pricesOf, Prints } from './Prints';
import { Turn } from './Turn';
import { Pic, useComing } from './Pic';

export function CardImage({ card, back, size = 'normal', fly }: { card: Card; back?: boolean; size?: 'normal' | 'large'; fly?: boolean }) {
  const side = back ? card.backImages : card.images, [src, lost] = useComing(side?.[size], side?.normal);
  if (!src) {
    const bare = !card.typeLine && !card.oracleText; // only its name is here
    const f = card.faces?.[back ? 1 : 0] ?? card;
    return (
      <div className={`card-img fallback-card ${bare ? 'bare' : ''}`}>
        <strong>{bare ? card.name : f.name}</strong>
        {bare ? card.waiting && <span>The card comes when you’re online</span> : <><ManaCost cost={f.manaCost} /><span>{f.typeLine}</span>{f.oracleText?.split('\n').map((t, i) => <p key={i}><OracleText text={t} /></p>)}{cornerOf(f) && <b>{cornerOf(f)}</b>}</>}
      </div>
    );
  }
  return <img className="card-img" src={src} alt={card.name} draggable={false} data-fly={fly && !back ? '' : undefined} onError={lost} />;
}

const cornerOf = (f: Pick<CardFace, 'power' | 'toughness' | 'loyalty'>) => (f.power != null && f.toughness != null ? `${f.power}/${f.toughness}` : f.loyalty != null ? `Loyalty ${f.loyalty}` : null);
/** One face written out the way a card is: name and cost, type, rules, and the corner figures. */
function Face({ f }: { f: CardFace }) {
  const pt = cornerOf(f);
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

const large = (url: string | null | undefined) => url?.replace('/normal/', '/large/');
/** Another printing in the hand. The picture the ledge already has stands behind the large one until that has come. */
function HeldImage({ front, name, fly }: { front: string; name: string; fly: boolean }) {
  const [src, lost] = useComing(large(front), front);
  return src ? <img className="card-img" src={src} style={{ backgroundImage: `url("${front}")` }} alt={name} data-fly={fly ? '' : undefined} draggable={false} onError={lost} /> : <div className="card-img fallback-card bare"><strong>{name}</strong></div>;
}

/**
 * A card, large and in your hand: drag it round or tap it to see its other side. Under it what it says,
 * written out, and every printing of it with its price (`prints`); one of those taken in the hand is
 * the card shown, until the sheet closes.
 */
export function CardModal({ card, onClose, actions, pid, foil, image, onNote, prints = true, onTake, onHold, more }: { /** Between what it says and its printings. */ more?: ReactNode; card: Card; onClose: () => void; actions?: ReactNode; pid?: number | string; foil?: boolean; /** Another printing's picture. */ image?: string | null; onNote?: (note: string) => void; prints?: boolean; /** The printing in the hand becomes the one in the deck. */ onTake?: (p: Printing) => void; /** Another printing was taken in the hand. Then the page says itself which one it is. */ onHold?: (p: Printing) => void }) {
  const [back, setBack] = useState(false);
  const [held, setHeld] = useState<Printing | null>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const front = held?.image ?? image ?? card.images.normal, light = front;
  const other = held?.back ?? card.backImages?.normal;
  const take = (p: Printing) => {
    setHeld(p);
    onHold?.(p);
    setBack(false);
    sheet.current?.closest('.modal')?.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  return (
    <Modal onClose={onClose}>
      <div className="card-sheet" ref={sheet}>
        <div className="sheet-hero card-hero">
          {light && <span className="sheet-light" style={{ backgroundImage: `url("${light}")` }} aria-hidden />}
          <Turn label={other ? 'the card’s other side' : 'the back of the card'} turned={back} onTurn={setBack}>
            <Solid className="held-card" sides={{
              front: <span className="hc-front">{held || image ? <HeldImage key={front} front={front!} name={card.name} fly={!held} /> : <CardImage card={card} size="large" fly />}{(foil || (held && !held.finishes.includes('nonfoil'))) && <i className="foil"><b /></i>}</span>,
              back: other ? <img className="card-img" src={large(other)!} alt="" draggable={false} /> : <b className="card-back" />, left: <i />, right: <i />,
            }} />
          </Turn>
          {held && !onHold && <p className="held-line" role="status"><strong>{held.setName}</strong><span>{[`${held.set.toUpperCase()} ${held.number}`, held.released.slice(0, 4), ...pricesOf(held)].join(', ')}</span></p>}
          {held && onTake && <button type="button" className="btn sm primary" onClick={() => { onTake(held); setHeld(null); }}>Use this printing</button>}
          {other && <button type="button" className="btn sm" onClick={() => setBack((b) => !b)}><i className="ink" data-ico="refresh" aria-hidden />{back ? 'See the front' : 'See the back'}</button>}
          <Crown pic={light && <img src={light} alt="" />} name={card.name} />
        </div>
        {actions}
        {(card.faces?.length ? card.faces : card.typeLine ? [card] : []).map((f: CardFace, i) => <Face key={i} f={f} />)}
        {pid != null && <CardNote key={card.id} pid={pid} card={card} onChanged={onNote} />}
        {more}
        {prints && <Prints card={card} inHand={held?.scryfallId ?? /\/([0-9a-f-]{36})\./.exec(image ?? card.images.normal ?? '')?.[1] ?? null} onShow={take} />}
        {card.scryfallUri && <a className="btn ghost" href={held ? `https://scryfall.com/card/${held.set}/${encodeURIComponent(held.number)}` : card.scryfallUri} target="_blank" rel="noreferrer">Open on Scryfall</a>}
      </div>
    </Modal>
  );
}

/** A card in a wall of them. `badge` says where it stands, `kind` in which colour. */
export function CardTile({ card, onClick, badge, kind }: { card: Card; onClick: () => void; badge?: string; kind?: Decision }) {
  return (
    <button type="button" className="tile" onClick={onClick} aria-label={badge ? `${card.name}, ${badge.toLowerCase()}` : card.name}>
      <Pic src={card.images.normal} name={card.name} />
      {badge && <span className={`badge ${kind ?? ''}`}>{badge}</span>}
    </button>
  );
}
