import { useEffect, useState } from 'react';
import { useDebounced } from '../../../shared/hooks';
import { api, type Card } from '../api';
import { Stack } from './Deck';
import { ManaCost } from './Mana';
import { flamesOf, OnMold } from './Mold';

/** Who leads: a name typed, the commander on the table once it is chosen. `plain` says nothing about the cards its colors allow. */
export function CommanderPicker({ value, lit, onChange, plain }: { value: Card | null; /** Marks lit on the table, of a hundred. */ lit: number | null; onChange: (c: Card | null) => void; plain?: boolean }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Card[] | null>(null);
  const [busy, setBusy] = useState(false);
  const dq = useDebounced(q.trim(), 400);

  useEffect(() => {
    if (dq.length < 2) { setResults(null); return; }
    let cancelled = false;
    setBusy(true);
    api.commanders(dq)
      .then((r) => !cancelled && setResults(r))
      .catch(() => !cancelled && setResults([]))
      .finally(() => !cancelled && setBusy(false));
    return () => { cancelled = true; };
  }, [dq]);

  if (value) {
    return (
      <section className="lead">
        <OnMold lit={lit} burn={flamesOf(value.colorIdentity)}><span className="lead-card"><Stack art={value.images.large ?? value.images.normal} /></span></OnMold>
        <h1>{value.name}</h1>
        {!plain && <p className="muted identity">Every card in its colors <ManaCost cost={value.colorIdentity.length ? value.colorIdentity.map((c) => `{${c}}`).join('') : '{C}'} /></p>}
        <button type="button" className="btn ghost sm" onClick={() => onChange(null)}>Another commander</button>
      </section>
    );
  }
  return (
    <section className={`lead first ${results ? 'found' : ''}`}>
      {!results && <OnMold lit={lit}><span className="lead-card"><Stack art={null} /></span></OnMold>}
      <h1>Who leads the deck?</h1>
      <div className="suggest">
        <label className="find-box"><i className="ink" data-ico="search" aria-hidden /><input className="input" type="search" value={q} placeholder="A commander’s name" aria-label="A commander’s name" autoCorrect="off" enterKeyHint="search"
          onChange={(e) => setQ(e.target.value)} /></label>
        {dq.length >= 2 && (
          <ul>
            {busy && !results && <li className="muted small say">Looking…</li>}
            {results?.length === 0 && <li className="muted small say">No commander by that name</li>}
            {results?.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => { onChange(c); setQ(''); setResults(null); }}>
                  {c.images.artCrop && <img src={c.images.artCrop} alt="" />}
                  <span>{c.name}</span>
                  <ManaCost cost={c.manaCost} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
