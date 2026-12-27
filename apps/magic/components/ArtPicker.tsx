import { Wait } from '../../../shared/bits';
import { useEffect, useState } from 'react';
import { api, type Card } from '../api';
import { labelLine, namedCard, type Printing } from '../scryfall';
import { Modal } from '../../../shared/Modal';

type Art = { image: string; card?: string; label: string } | null;

/**
 * Choose the picture of a project or a deck: any printing of the commander (or of any
 * other card, found by name). The choice only changes how it looks.
 */
export function ArtPicker({ title, commander, art, onPick, onClose }: { title: string; commander: Card | null; art: Art | undefined; onPick: (art: Art) => void; onClose: () => void }) {
  const [card, setCard] = useState<{ oracleId: string; name: string } | null>(
    commander ? { oracleId: commander.id, name: commander.name } : null,
  );
  const [prints, setPrints] = useState<Printing[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [finding, setFinding] = useState(false);
  const chosen = art?.image ?? null;

  useEffect(() => {
    if (!card) return;
    let alive = true;
    setPrints(null);
    setError(null);
    api.printingsOf(card.oracleId)
      .then((list) => alive && setPrints(list.filter((p) => p.artCrop)))
      .catch(() => alive && setError('Its printings aren’t loading right now.'));
    return () => { alive = false; };
  }, [card]);

  const pick = (a: Art) => { onPick(a); onClose(); };

  const find = async () => {
    if (!q.trim()) return;
    setFinding(true);
    const c = await namedCard(q.trim());
    setFinding(false);
    if (c) setCard(c);
    else setError(`No card called “${q.trim()}”.`);
  };

  return (
    <Modal onClose={onClose}>
      <div className="art-picker">
        <h2>{title}</h2>
        <form className="find-box" onSubmit={(e) => { e.preventDefault(); void find(); }}>
          <i className="ink" data-ico="search" aria-hidden />
          <input className="input" type="search" value={q} placeholder="Another card’s name" aria-label="Another card’s name" autoCorrect="off" enterKeyHint="search" onChange={(e) => setQ(e.target.value)} />
        </form>
        {error ? <p className="error small mid-line">{error}</p>
          : <p className="small muted mid-line">{finding ? 'Looking for it…' : card ? `${card.name}${prints ? `, ${prints.length} printing${prints.length === 1 ? '' : 's'}` : ''}` : 'Name a card to see its printings'}</p>}
        <div className="print-wall">
          {commander && (
            <button type="button" className={`print ${!chosen ? 'on' : ''}`} aria-pressed={!chosen} onClick={() => pick(null)}>
              {commander.images.normal ? <img src={commander.images.normal} alt="" /> : <span className="card-back" />}
              <strong>The usual one</strong><span>{commander.name}</span>
            </button>
          )}
          {prints?.map((pr) => (
            <button type="button" key={pr.scryfallId} className={`print ${chosen === pr.artCrop ? 'on' : ''}`} aria-pressed={chosen === pr.artCrop}
              onClick={() => pick({ image: pr.artCrop!, card: pr.image?.replace('/normal/', '/large/') ?? undefined, label: `${card?.name ?? ''}, ${pr.setName}` })}>
              <img src={pr.image ?? pr.artCrop!} alt="" loading="lazy" />
              <strong>{pr.setName}</strong>
              <span>{labelLine([`${pr.set.toUpperCase()} ${pr.number}`, ...pr.labels])}</span>
            </button>
          ))}
        </div>
        {card && !prints && !error && <Wait as="cards" n={6} />}
      </div>
    </Modal>
  );
}
