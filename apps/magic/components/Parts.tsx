import { useNavigate } from 'react-router-dom';
import { PARTS, partTo, type Part } from '../collection';

/** The four parts of the collection, and under them what the one looked at is worth. */
export function Parts({ at, worth }: { at: Part; worth?: { figure: string | null; of: string } }) {
  const nav = useNavigate();
  return (
    <>
      <div className="seg views parts" role="group" aria-label="Your collection">
        {PARTS.map(([p, name]) => <button key={p} type="button" className={at === p ? 'on' : ''} aria-pressed={at === p} onClick={() => at === p || nav(partTo(p), { replace: true })}>{name}</button>)}
      </div>
      {worth && <p className="worth" aria-live="polite"><b>{worth.figure ?? '…'}</b><span>{worth.of}</span></p>}
    </>
  );
}
