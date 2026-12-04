import { useEffect, useState } from 'react';
import { api, type Project } from '../api';
import { namedCard, type Printing } from '../scryfall';
import { Modal } from './CardModal';

/**
 * Choose the art shown for a project: any printing of the commander (or of any
 * other card, found by name). The choice only changes how the project looks.
 */
export function ArtPicker({ project, onSaved, onClose }: { project: Project; onSaved: (p: Project) => void; onClose: () => void }) {
  const [card, setCard] = useState<{ oracleId: string; name: string } | null>(
    project.commander ? { oracleId: project.commander.id, name: project.commander.name } : null,
  );
  const [prints, setPrints] = useState<Printing[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [finding, setFinding] = useState(false);
  const chosen = project.art?.image ?? null;

  useEffect(() => {
    if (!card) return;
    let alive = true;
    setPrints(null);
    setError(null);
    api.printingsOf(card.oracleId)
      .then((list) => alive && setPrints(list.filter((p) => p.artCrop)))
      .catch(() => alive && setError('Could not load the printings.'));
    return () => { alive = false; };
  }, [card]);

  const pick = (art: { image: string; card?: string; label: string } | null) =>
    void api.setArt(project.id, art).then((p) => { onSaved(p); onClose(); });

  const find = async () => {
    if (!q.trim()) return;
    setFinding(true);
    const c = await namedCard(q.trim());
    setFinding(false);
    if (c) setCard(c);
    else setError(`No card found for “${q.trim()}”.`);
  };

  return (
    <Modal onClose={onClose}>
      <div className="stack" style={{ gridColumn: '1 / -1' }}>
        <h2>Project art</h2>
        <form className="row" onSubmit={(e) => { e.preventDefault(); void find(); }}>
          <input className="input" style={{ flex: 1, minWidth: 180 }} value={q} placeholder="Art from another card (name)"
            onChange={(e) => setQ(e.target.value)} />
          <button className="btn sm" disabled={finding || !q.trim()}>{finding ? 'Finding…' : 'Show its arts'}</button>
        </form>
        {card && <span className="small muted">Printings of {card.name}{prints ? ` · ${prints.length}` : ''}</span>}
        {error && <p className="error small" style={{ margin: 0 }}>{error}</p>}
        <div className="art-grid">
          {project.commander && (
            <button className={`art-tile ${!chosen ? 'on' : ''}`} onClick={() => pick(null)}>
              {project.commander.images.normal ? <img src={project.commander.images.normal} alt="" /> : <span className="thumb-empty" />}
              <span className="print-set">Default</span>
              <span className="print-meta">The commander's usual art</span>
            </button>
          )}
          {prints?.map((pr) => (
            <button key={pr.scryfallId} className={`art-tile ${chosen === pr.artCrop ? 'on' : ''}`}
              onClick={() => pick({ image: pr.artCrop!, card: pr.image?.replace('/normal/', '/large/') ?? undefined, label: `${card?.name ?? ''} · ${pr.setName}` })}>
              <img src={pr.image ?? pr.artCrop!} alt={`${card?.name}, ${pr.setName}`} loading="lazy" />
              <span className="print-set">{pr.setName}</span>
              <span className="print-meta">{pr.set.toUpperCase()} · #{pr.number}{pr.labels.length ? ` · ${pr.labels.join(', ')}` : ''}</span>
            </button>
          ))}
        </div>
        {card && !prints && !error && <div className="spinner" />}
      </div>
    </Modal>
  );
}
