import { useEffect, useState, type ReactNode } from 'react';
import { useCollection } from '../../../shared/db';
import { say } from '../../../shared/say';
import type { Card, PrintingPick } from '../api';
import { money, useRate } from '../money';
import { owned, OWNED, ownedId, type Owned } from '../owned';
import { usePrices } from '../prices';
import { toPick } from '../scryfall';
import { CardModal } from './CardModal';

/** A card and how many of it you own: of the printing in the hand, plain or foil. Another printing from the ledge has a count of its own. */
export function OwnedSheet({ card, pick: first, onClose, children, more }: { card: Card; pick: PrintingPick; onClose: () => void; /** Under how many are yours. */ children?: (pick: PrintingPick) => ReactNode; more?: ReactNode }) {
  const [pick, setPick] = useState(first);
  const rows = useCollection<Owned>(OWNED);
  useRate();
  const mine = rows?.filter((o) => o.card === card.id) ?? [], here = mine.find((o) => o.id === ownedId(pick)), n = here?.n ?? 0, others = mine.reduce((a, o) => a + o.n, 0) - n;
  const [asked, setAsked] = useState([{ id: card.id, n: 1, pick }]);
  useEffect(() => setAsked([{ id: card.id, n: 1, pick }]), [card.id, pick]);
  const price = usePrices(asked).one({ id: card.id, n: 1, pick });
  const step = (by: number) => {
    const was = here;
    void owned.step(card, pick, by).then(() => { if (was && was.n + by <= 0) say(`${card.name} taken out`, () => owned.putBack(was)); }).catch((e: Error) => say(e.message));
  };
  const both = pick.finishes.includes('nonfoil') && pick.finishes.some((f) => f !== 'nonfoil');
  return (
    <CardModal card={card} more={more} image={first.image ?? undefined} foil={pick.foil} onClose={onClose} onHold={(p) => setPick(p ? toPick(p, pick.foil && p.finishes.some((f) => f !== 'nonfoil')) : first)}
      actions={<>
        <p className="own-line"><strong>{pick.setName}</strong><span className="muted">{pick.set.toUpperCase()} {pick.number}</span><b>{price === undefined ? '…' : price === null ? 'No price' : money(price)}</b></p>
        {both && (
          <div className="seg" role="group" aria-label="Finish">
            {[false, true].map((f) => <button key={String(f)} type="button" className={pick.foil === f ? 'on' : ''} aria-pressed={pick.foil === f} onClick={() => setPick({ ...pick, foil: f })}>{f ? 'Foil' : 'Not foil'}</button>)}
          </div>
        )}
        <div className="land in-deck" role="group" aria-label={`${card.name}: how many you own`}>
          <button type="button" className="pebble less" aria-label="One less" disabled={!n} onClick={() => step(-1)} />
          <p aria-live="polite"><b>{n}</b>yours</p>
          <button type="button" className="pebble more" aria-label="One more" onClick={() => step(1)} />
        </div>
        {others > 0 && <p className="small muted mid-line">{others} more in other printings</p>}
        {children?.(pick)}
      </>} />
  );
}
