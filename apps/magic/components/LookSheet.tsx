import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { None, Trouble, Wait } from '../../../shared/bits';
import { TONGUE } from '../../../shared/day';
import { Modal } from '../../../shared/Modal';
import { say } from '../../../shared/say';
import { FORMATS, formatName, type PrintingPick } from '../api';
import { decks, faceOf, forging, standing, type Opened } from '../decks';
import { emptyAsk, rulings, type Ask, type Ruling } from '../search';
import { emptyBuilder } from '../query';
import { toCard, toPick, toPrinting } from '../scryfall';
import { OwnedSheet } from './OwnedSheet';

const STATUS: Record<string, string> = { banned: 'Banned', restricted: 'Restricted' };
const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(TONGUE, { month: 'long', day: 'numeric', year: 'numeric' });

/** What was said about how a card works, asked for when somebody opens it. */
function Rulings({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState<Ruling[] | 'error' | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    setAll(null);
    rulings(id).then((r) => alive && setAll(r)).catch(() => alive && setAll('error'));
    return () => { alive = false; };
  }, [open, id, tries]);
  return (
    <details className="fold" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Rulings</summary>
      <div className="fold-body rulings">
        {all === 'error' ? <Trouble onRetry={() => setTries((n) => n + 1)}>The rulings aren’t loading right now.</Trouble>
          : !all ? open && <Wait as="lines" n={3} /> : !all.length ? <p className="muted mid-line">None for this card</p>
            : all.map((r, i) => <p key={i}>{r.text}<span className="small muted">{day(r.date)}</span></p>)}
      </div>
    </details>
  );
}

/** Which deck takes the card. */
function ToDeck({ raw, pick, onClose }: { raw: any; pick: PrintingPick; onClose: () => void }) {
  const [all, setAll] = useState<Opened[] | null>(null);
  useEffect(() => { let alive = true; decks.all().then((d) => alive && setAll(d)).catch((e: Error) => say(e.message)); return () => { alive = false; }; }, []);
  const card = toCard(raw);
  const put = (x: Opened) => void decks.add(x.deck.id, card, 1, pick).then(() => { onClose(); say(`Added to ${x.deck.name}`, () => decks.step(x.deck.id, card.id, -1)); }).catch((e: Error) => say(e.message));
  return (
    <Modal narrow onClose={onClose}>
      <h2 className="mid-line">Add to a deck</h2>
      {!all ? <Wait as="lines" n={3} /> : !all.length ? <><None ico="cards">No deck of yours yet</None><Link className="btn wide-btn" to="/magic/collection/new">New deck</Link></> : (
        <div className="rows deck-picks">
          {all.map((x) => {
            const has = x.deck.cards.find((c) => c.id === card.id)?.n, face = faceOf(x);
            return (
              <button key={x.deck.id} type="button" className="deck-row" onClick={() => put(x)}>
                {face ? <img src={face} alt="" loading="lazy" /> : <i className="thumb-empty" aria-hidden />}
                <span><strong>{x.deck.name}</strong><span className="small muted">{has ? `${has} in it` : forging(x.deck) ? standing(x.count, x.size) : `${x.count} cards`}</span></span>
              </button>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

/**
 * A card looked up: what it is, how many are yours, where it is legal, its rulings, every printing with its
 * price, and the ways on from it. `raw` is the card as Scryfall sends it.
 */
export function LookSheet({ raw, onClose, onAsk }: { raw: any; onClose: () => void; /** Another search begins from it. */ onAsk?: (a: Ask) => void }) {
  const [to, setTo] = useState<PrintingPick | null>(null);
  const card = toCard(raw), pick = toPick(toPrinting(raw), false);
  const legal = FORMATS.filter((f) => raw.legalities?.[f]), builder = emptyBuilder();
  const go = (b: Partial<typeof builder>, x: Partial<Ask> = {}) => () => { onClose(); onAsk!(emptyAsk({ b: { ...builder, ...b }, ...x })); };
  const kinds = [...new Set(((card.typeLine ?? '').split(' // ')[0].split(' — ')[1] ?? '').split(/\s+/).filter(Boolean))].slice(0, 2);
  return (
    <>
      <OwnedSheet card={card} pick={pick} onClose={onClose} more={<>
        {onAsk && <div className="chips look-on" role="group" aria-label="Search on from it">
          {raw.artist && <button type="button" className="chip" onClick={go({ artist: raw.artist }, { show: 'art', order: 'new' })}>Art by {raw.artist}</button>}
          <button type="button" className="chip" onClick={go({ sets: raw.set }, { order: 'set' })}>{raw.set_name}</button>
          {kinds.map((k) => <button key={k} type="button" className="chip" onClick={go({ subtypes: k })}>{k}</button>)}
        </div>}
        <div className="folds">
          {legal.length > 0 && <details className="fold">
            <summary>Where it is legal</summary>
            <div className="fold-body">
              {raw.game_changer && <p className="small muted mid-line">A Game Changer in Commander</p>}
              <dl className="legal">{legal.map((f) => <div key={f} className={raw.legalities[f]}><dt>{formatName(f)}</dt><dd>{raw.legalities[f] === 'legal' ? <i className="ink" data-ico="check" role="img" aria-label="Legal" /> : STATUS[raw.legalities[f]] ?? <span role="img" aria-label="Not legal">–</span>}</dd></div>)}</dl>
            </div>
          </details>}
          <Rulings id={raw.id} />
        </div>
      </>}>
        {(p) => <button type="button" className="btn wide-btn" onClick={() => setTo(p)}>Add to a deck</button>}
      </OwnedSheet>
      {to && <ToDeck raw={raw} pick={to} onClose={() => setTo(null)} />}
    </>
  );
}
