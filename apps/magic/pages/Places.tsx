import { useEffect, useState } from 'react';
import { Icon } from '../../../shared/icons';
import { doorTo } from '../components/Door';
import { Medallion, OnTable } from '../components/TableTop';
import { Stack } from '../components/Deck';

/** Still to come: the place is there, and says so. */
export const SearchPage = () => (
  <main className="page projects-page">
    <section className="lead first place">
      <Medallion><Icon name="search" size={64} /></Medallion>
      <h1>Search</h1>
      <p className="muted">Nothing here yet. This is where you’ll look things up.</p>
    </section>
  </main>
);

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
          <h1>Play</h1>
          <p className="muted">The first time needs a connection.</p>
        </section>
      ) : <div className="spinner" />}
    </main>
  );
}
