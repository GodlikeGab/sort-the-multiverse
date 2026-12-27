import { useEffect, useState } from 'react';
import { doorTo } from '../components/Door';
import { OnTable } from '../components/TableTop';
import { Stack } from '../components/Deck';

/** The page beside this app (Door.tsx) has a tab: this one only leads there, and is not left behind in the way back. */
export function PlayPage() {
  const [off, setOff] = useState(false);
  useEffect(() => {
    // Without a connection it is there only on a phone that has opened it before.
    const go = () => { if (navigator.onLine || doorTo('')) { setOff(false); location.replace('./play/'); } else setOff(true); };
    go();
    window.addEventListener('online', go);
    return () => window.removeEventListener('online', go);
  }, []);
  return (
    <main className="page projects-page" aria-busy={!off}>
      {off ? (
        <section className="lead first">
          <OnTable><span className="lead-card"><Stack art={null} /></span></OnTable>
          <h1>Proving Ground</h1>
          <p className="muted">The first time needs a connection.</p>
        </section>
      ) : <div className="spinner" />}
    </main>
  );
}
