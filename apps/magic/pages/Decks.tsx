import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Empty } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { Light, Stack } from '../components/Deck';
import { Disc } from '../components/Disc';
import { Shelf } from '../components/Shelf';
import { OnTable } from '../components/TableTop';
import { Views } from '../components/Views';
import { decks, faceOf, standing, type Opened } from '../decks';
import { useCopy } from '../components/Copy';
import { wakeKeyboard } from '../keyboard';

/** The deck the table stood at last. */
let stood: string | null = null;

/** Your own decks round the table, beside the projects. */
export default function Decks() {
  const [all, setAll] = useState<Opened[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [id, setId] = useState(stood);
  const words = useRef<HTMLElement>(null);
  const nav = useNavigate();
  useEffect(() => {
    let alive = true;
    const load = () => decks.all().then((d) => alive && setAll(d)).catch((e: Error) => alive && setError(e.message));
    void load();
    window.addEventListener('stm:projects', load); // card texts that came after a restore
    return () => { alive = false; window.removeEventListener('stm:projects', load); };
  }, []);
  const at = Math.max(0, all?.findIndex((x) => x.deck.id === id) ?? 0), x = all?.[at];
  const copy = useCopy(x?.deck);

  if (error) return <main className="page"><Views at="decks" /><Empty ico="cards" title="Your decks could not be read" text={error} /></main>;
  if (!all) return <main className="page"><Views at="decks" /><div className="spinner" /></main>;
  if (!x) return (
    <main className="page projects-page decks-page">
      <Views at="decks" />
      <section className="lead first">
        <OnTable><span className="lead-card"><Stack art={null} /></span></OnTable>
        <h1>Your decks</h1>
        <p className="muted">A precon, a list from somewhere else, or your own cards one by one.</p>
        <div className="lead-acts"><Link className="btn primary" to="/magic/projects/decks/new">New deck</Link></div>
      </section>
    </main>
  );
  const { deck } = x, to = `/magic/projects/decks/${deck.id}`;
  return (
    <main className="page projects-page decks-page">
      <Light src={faceOf(x)} colors={x.colors} />
      <Views at="decks" />
      <Shelf at={at} setAt={(i) => { stood = all[i].deck.id; setId(stood); }} behind={[]} words={words} onOpen={() => nav(to)}
        decks={all.map((d) => ({ id: d.deck.id, name: d.deck.name, art: faceOf(d), n: d.count, colors: d.colors, lit: Math.min(100, d.count) }))} />
      <section className="lead" ref={words}>
        <Fragment key={deck.id}>
          <h1><Link to={to}>{deck.name}</Link><Crown pic={faceOf(x) && <img src={faceOf(x)!} alt="" />} name={deck.name} /></h1>
          <p className="muted">{standing(x.count)}</p>
          <div className="discs">
            <Disc to={`${to}/add`} onClick={wakeKeyboard} ico="plus" name="Add" say={`Add cards to ${deck.name}`} />
            <Disc big to={to} ico="cards" name="Open" say={`Open ${deck.name}`} lit={Math.min(1, x.count / x.size)} tone={x.count === x.size ? 'done' : ''} />
            <Disc ico="list" name={copy.copied ? 'Copied' : 'Copy'} say="Copy the list" onClick={copy.copy} disabled={!x.count} />
          </div>
        </Fragment>
      </section>
      <div className="lead-acts shelf-acts"><Link className="btn" to="/magic/projects/decks/new"><i className="ink" data-ico="plus" aria-hidden />New deck</Link></div>
    </main>
  );
}
