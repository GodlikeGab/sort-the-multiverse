import type { ReactNode } from 'react';
import { say } from '../../../shared/say';
import { canLead, decks, paired, pictureOf, type Opened } from '../decks';
import { toPick } from '../scryfall';
import { CardModal } from './CardModal';

/** A card of your deck: how many, whether it leads, and its printings, one of which can become the deck's. */
export function DeckCardSheet({ x, id, onChanged, onClose, children }: { /** What stands above how many there are. */ children?: ReactNode; x: Opened; id: string; onChanged: () => unknown; onClose: () => void }) {
  const { deck, of } = x, card = of.get(id), here = deck.cards.find((c) => c.id === id);
  if (!card || !here) return null;
  const led = deck.leaders.includes(id);
  const done = (job: Promise<unknown>) => void job.then(onChanged).catch((e: Error) => say(e.message));
  const less = () => {
    if (here.n > 1) return done(decks.step(deck.id, id, -1));
    done(decks.step(deck.id, id, -1).then(() => { onClose(); say(`${card.name} taken out`, () => decks.putBack(deck.id, here, led).then(onChanged)); }));
  };
  const beside = !led && deck.leaders.length === 1 && paired(of.get(deck.leaders[0]), card);
  return (
    <CardModal key={id} card={card} image={here.pick ? pictureOf(deck, id, of) : undefined} foil={here.pick?.foil} onClose={onClose}
      onTake={(p) => done(decks.setPick(deck.id, id, toPick(p, false)).then(() => say(`Now the one from ${p.setName}`)))}
      actions={<>
        {children}
        <div className="land in-deck" role="group" aria-label={`${card.name} in the deck`}>
          <button type="button" className="pebble less" aria-label={here.n > 1 ? 'One less' : 'Take it out'} onClick={less} />
          <p aria-live="polite"><b>{here.n}</b>in the deck</p>
          <button type="button" className="pebble more" aria-label="One more" onClick={() => done(decks.step(deck.id, id, 1))} />
        </div>
        {led ? <p className="small muted mid-line">{deck.leaders.length > 1 ? 'One of its two commanders' : 'Its commander'}</p>
          : canLead(card) && <button type="button" className="btn wide-btn" onClick={() => done(decks.lead(deck.id, card).then(() => say(beside ? `${card.name} leads it too` : `${card.name} leads the deck`)))}>{beside ? 'Second commander' : 'Make it the commander'}</button>}
      </>} />
  );
}
