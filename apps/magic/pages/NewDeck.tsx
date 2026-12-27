import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { None } from '../../../shared/bits';
import { matcher } from '../../../shared/find';
import { Modal } from '../../../shared/Modal';
import { say } from '../../../shared/say';
import type { Card } from '../api';
import { categoryOf } from '../cards';
import { CardTile } from '../components/CardModal';
import { CommanderPicker } from '../components/CommanderPicker';
import { Light, Stack } from '../components/Deck';
import { Disc } from '../components/Disc';
import { ManaCost } from '../components/Mana';
import { OnTable } from '../components/TableTop';
import { readList } from '../decklist';
import { canLead, countOf, decks, findList, preconFaces, preconList, precons, standing, type Found, type Precon } from '../decks';

const HERE = '/magic/projects/decks/new';
const trouble = (e: unknown) => say((e as Error).message, undefined, { ms: 5000 });

/** A precon before it is taken: its commander as printed in it. */
function PreconSheet({ p, onClose }: { p: Precon; onClose: () => void }) {
  const nav = useNavigate();
  const [faces, setFaces] = useState<(string | null)[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { let alive = true; preconFaces(p).then((f) => alive && setFaces(f)).catch(() => {}); return () => { alive = false; }; }, [p]);
  const take = async () => {
    setBusy(true);
    try {
      const f = await findList(preconList(p));
      if (f.lost.length) say(`${f.lost.length} of its cards could not be found`, undefined, { ms: 6000 });
      nav(`/magic/projects/decks/${await decks.create({ name: p.name, leaders: f.leaders, cards: f.cards, from: { name: p.name, set: p.set } })}`, { replace: true });
    } catch (e) { trouble(e); setBusy(false); }
  };
  return (
    <Modal narrow onClose={onClose}>
      <div className="precon-sheet">
        <div className="precon-faces">{p.leaders.map((l, i) => <span key={l}>{faces[i] ? <img src={faces[i]!} alt={l} /> : <b className="card-back" />}</span>)}</div>
        <h2>{p.name}</h2>
        <p className="muted mid-line">{p.leaders.join(' and ')}</p>
        <p className="small muted mid-line">{p.set}, {p.date.slice(0, 4)}</p>
        <button type="button" className="btn primary wide-btn" disabled={busy} onClick={() => void take()}>{busy ? 'Fetching its cards…' : 'Add this deck'}</button>
      </div>
    </Modal>
  );
}

/** Every official Commander deck, the newest first (a Collector.s Edition only when it is looked for), or by a part of its name, its commander or its set. */
function Precons() {
  const [all, setAll] = useState<Precon[] | null>(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Precon | null>(null);
  useEffect(() => { precons().then(setAll).catch(trouble); }, []);
  const shown = useMemo(() => { if (!q.trim()) return all?.filter((p) => !/Collector.s Edition/.test(p.name)); const fits = matcher(q); return all?.filter((p) => fits(`${p.name} ${p.leaders.join(' ')} ${p.set} ${p.date.slice(0, 4)}`)); }, [all, q]);
  const years = useMemo(() => { const m = new Map<string, Precon[]>(); for (const p of shown ?? []) { const y = p.date.slice(0, 4); m.set(y, [...(m.get(y) ?? []), p]); } return [...m]; }, [shown]);
  return (
    <main className="page new-deck precons">
      <Link to={HERE} replace className="back-link">‹ New deck</Link>
      <h1>Precons</h1>
      <label className="find-box"><i className="ink" data-ico="search" aria-hidden /><input className="input" type="search" value={q} placeholder="Deck, commander or set" aria-label="Deck, commander or set" autoCorrect="off" enterKeyHint="search" onChange={(e) => setQ(e.target.value)} /></label>
      {shown?.length === 0 && <None ico="search">No precon by that name</None>}
      {years.map(([y, ps]) => (
        <section key={y}>
          <h2 className="sec-head">{y}</h2>
          <div className="rows">
            {ps.map((p) => (
              <button key={p.name + p.set} type="button" className="deck-row precon" onClick={() => setOpen(p)}>
                <span><strong>{p.name}</strong><span className="small muted">{p.leaders.map((l) => l.split(',')[0]).join(' and ')}</span></span>
                <ManaCost cost={p.colors ? [...p.colors].map((c) => `{${c}}`).join('') : '{C}'} />
              </button>
            ))}
          </div>
        </section>
      ))}
      {open && <PreconSheet p={open} onClose={() => setOpen(null)} />}
    </main>
  );
}

/** A list pasted in; what it became is shown before anything is saved. */
function Pasted() {
  const nav = useNavigate();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [got, setGot] = useState<Found | null>(null);
  const [name, setName] = useState('');
  const [leader, setLeader] = useState<string[]>([]);
  const lines = useMemo(() => { const l = readList(text); return countOf({ cards: [...l.leaders, ...l.main] as never }); }, [text]);
  const look = async () => {
    setBusy(true);
    try {
      const f = await findList(readList(text));
      if (!f.cards.length) { say('No card in this list was found'); return; }
      const able = f.cards.filter((c) => canLead(f.of.get(c.id)));
      setLeader(f.leaders.length ? f.leaders : able.length === 1 ? [able[0].id] : []);
      setName(f.name ?? '');
      setGot(f);
      window.scrollTo({ top: 0 });
    } catch (e) { trouble(e); } finally { setBusy(false); }
  };
  if (!got) return (
    <main className="page has-footer new-deck">
      <Link to={HERE} replace className="back-link">‹ New deck</Link>
      <h1>Paste a list</h1>
      <textarea className="input list-in" value={text} onChange={(e) => setText(e.target.value)} aria-label="The list" spellCheck={false} autoCorrect="off" autoCapitalize="off" placeholder={'1 Sol Ring\n1 Arcane Signet (C21) 235\n36 Forest'} />
      <div className="footer-bar"><div className="footer-inner">
        <button type="button" className="btn primary wide-btn" disabled={busy || !lines} onClick={() => void look()}>{busy ? 'Finding the cards…' : lines ? `Find ${lines === 1 ? 'the card' : `these ${lines} cards`}` : 'Find the cards'}</button>
      </div></div>
    </main>
  );
  const chosen = got.of.get(leader[0]), able = got.cards.filter((c) => canLead(got.of.get(c.id))), face = got.cards.find((c) => c.id === leader[0])?.pick?.image ?? chosen?.images.normal ?? null;
  const save = async () => {
    setBusy(true);
    await decks.create({ name: name.trim() || chosen?.name || 'My deck', leaders: leader, cards: got.cards }).then((id) => nav(`/magic/projects/decks/${id}`, { replace: true })).catch((e) => { trouble(e); setBusy(false); });
  };
  const n = countOf(got);
  return (
    <main className="page has-footer new-deck">
      <Light src={face} />
      <button type="button" className="back-link" onClick={() => setGot(null)}>‹ The list</button>
      {leader.length ? (
        <section className="lead">
          <OnTable colors={chosen?.colorIdentity} lit={Math.min(100, n)}><span className="lead-card"><Stack art={face} n={n} /></span></OnTable>
          <h1>{leader.map((l) => got.of.get(l)?.name).join(' and ')}</h1>
          <p className="muted">{standing(n)}</p>
          {able.length > 1 && <button type="button" className="btn ghost sm" onClick={() => setLeader([])}>Another commander</button>}
        </section>
      ) : (
        <section className="lead first found">
          <h1>{able.length ? 'Who leads the deck?' : standing(n)}</h1>
          {able.length > 0 && <div className="card-wall">{able.map((c) => <CardTile key={c.id} card={got.of.get(c.id)!} onClick={() => setLeader([c.id])} />)}</div>}
        </section>
      )}
      {got.lost.length > 0 && <div className="notice lost"><strong>Not found</strong><p className="small">{got.lost.join(', ')}</p></div>}
      {got.beside > 0 && <p className="small muted mid-line">{got.beside === 1 ? 'One card beside the deck is' : `${got.beside} cards beside the deck are`} left out</p>}
      <div className="field new-name"><label className="label" htmlFor="d-name">Deck name</label><input id="d-name" className="input" value={name} placeholder={chosen?.name ?? 'My deck'} onChange={(e) => setName(e.target.value)} /></div>
      <div className="footer-bar"><div className="footer-inner"><button type="button" className="btn primary wide-btn" disabled={busy} onClick={() => void save()}>{got.lost.length ? 'Add it without them' : 'Add this deck'}</button></div></div>
    </main>
  );
}

/** Only its commander, and the cards one by one after it. */
function Bare() {
  const nav = useNavigate();
  const [card, setCard] = useState<Card | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    await decks.create({ name: name.trim() || card?.name || 'My deck', leaders: card ? [card.id] : [], cards: card ? [{ id: card.id, name: card.name, cat: categoryOf(card.typeLine), n: 1 }] : [] })
      .then((id) => nav(`/magic/projects/decks/${id}`, { replace: true })).catch((e) => { trouble(e); setBusy(false); });
  };
  return (
    <main className="page has-footer new-page new-deck">
      <Light src={card?.images.large ?? card?.images.normal} colors={card?.colorIdentity} />
      <Link to={HERE} replace className="back-link">‹ New deck</Link>
      <CommanderPicker plain value={card} lit={card ? 1 : null} onChange={setCard} />
      <div className="field new-name"><label className="label" htmlFor="d-name">Deck name</label><input id="d-name" className="input" value={name} placeholder={card?.name ?? 'My deck'} onChange={(e) => setName(e.target.value)} /></div>
      <div className="footer-bar"><div className="footer-inner"><button type="button" className="btn primary wide-btn" disabled={busy || (!card && !name.trim())} onClick={() => void save()}>{card ? 'Create deck' : 'Create without a commander'}</button></div></div>
    </main>
  );
}

/** Three ways to a deck. */
export default function NewDeck() {
  const way = useSearchParams()[0].get('way');
  if (way === 'precon') return <Precons />;
  if (way === 'list') return <Pasted />;
  if (way === 'cards') return <Bare />;
  return (
    <main className="page new-deck">
      <Link to="/magic/projects/decks" className="back-link">‹ Decks</Link>
      <section className="lead first">
        <OnTable><span className="lead-card"><Stack art={null} /></span></OnTable>
        <h1>New deck</h1>
      </section>
      <div className="discs">
        <Disc to={`${HERE}?way=list`} ico="list" name="A list" say="Paste a list" />
        <Disc big to={`${HERE}?way=precon`} ico="cards" name="A precon" />
        <Disc to={`${HERE}?way=cards`} ico="plus" name="Card by card" />
      </div>
    </main>
  );
}
