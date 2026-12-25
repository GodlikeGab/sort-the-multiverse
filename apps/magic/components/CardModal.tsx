import { useEffect, useState, type ReactNode } from 'react';
import { Trouble, Wait } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { Modal } from '../../../shared/Modal';
import { askText } from '../../../shared/say';
import { Solid, Turnable } from '../../../shared/Solid';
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
        <span>{card.typeLine}</span>
        <p>{card.oracleText}</p>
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

/** The card's official rulings, read when the fold is opened. */
function Rulings({ card }: { card: Card }) {
  const [rows, setRows] = useState<{ date: string; text: string }[] | 'wait' | 'failed' | null>(null);
  if (!card.scryfallUri) return null;
  const read = () => { setRows('wait'); rulings(card).then(setRows).catch(() => setRows('failed')); };
  return (
    <details className="fold rulings" onToggle={(e) => { if (e.currentTarget.open && (rows === null || rows === 'failed')) read(); }}>
      <summary>Rulings</summary>
      <div className="fold-body">
        {rows === 'wait' || rows === null ? <Wait as="text" n={3} />
          : rows === 'failed' ? <Trouble onRetry={read}>The rulings aren’t loading right now.</Trouble>
          : !rows.length ? <p className="muted mid-line none">This card has no rulings</p>
          : rows.map((r, i) => <p key={i}><OracleText text={r.text} /><small>{new Date(`${r.date}T12:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</small></p>)}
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
    : <button type="button" className="btn" onClick={() => void write()}><i className="ink" data-ico="note" aria-hidden />Add a note</button>;
}

/** Oracle text for a card. Price and popularity are left out on purpose. */
export function CardDetails({ card }: { card: Card }) {
  const faces: CardFace[] = card.faces?.length ? card.faces : [card];
  return (
    <>
      {faces.map((f, i) => <Face key={i} f={f} />)}
      <CardWords card={card} />
      <Rulings key={card.id} card={card} />
    </>
  );
}

/** Your note on the card, and the card's page on Scryfall. */
export function CardFoot({ card, pid, onNote }: { card: Card; pid?: number | string; onNote?: (note: string) => void }) {
  if (pid == null && !card.scryfallUri) return null;
  return (
    <div className="card-foot no-ico">
      {pid != null && <CardNote key={card.id} pid={pid} card={card} onChanged={onNote} />}
      {card.scryfallUri && <a className="btn" href={card.scryfallUri} target="_blank" rel="noreferrer"><i className="ink" data-ico="link" aria-hidden />Scryfall</a>}
    </div>
  );
}

/** A card, large and in your hand: drag it round or tap it to see its other side. With `pid`, your note on it in that project. */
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
          {card.backImages && <button type="button" className="btn sm no-ico" onClick={() => setBack((b) => !b)}><i className="ink" data-ico="refresh" aria-hidden />{back ? 'See the front' : 'See the back'}</button>}
          <Crown pic={light && <img src={light} alt="" />} name={card.name} />
        </div>
        {actions}
        <CardDetails card={card} />
        <CardFoot card={card} pid={pid} onNote={onNote} />
      </div>
    </Modal>
  );
}

export function CardTile({ card, onClick, badge }: { card: Card; onClick: () => void; badge?: ReactNode }) {
  return (
    <button type="button" className="tile" onClick={onClick} aria-label={card.name}>
      {card.images.normal ? <img src={card.images.normal} alt="" loading="lazy" /> : <span className="plain-card">{card.name}</span>}
      {badge && <span className="badge">{badge}</span>}
    </button>
  );
}
