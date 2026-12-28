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
import { flamesOf, OnMold } from '../components/Mold';
import { readList } from '../decklist';
import { partTo } from '../collection';
import { canLead, countOf, decks, findList, preconFaces, preconList, precons, sideDecks, standing, type Found, type Precon } from '../decks';

const HERE = '/magic/collection/new';
const deckTo = (id: string) => `/magic/collection/deck/${id}`;
const trouble = (e: unknown) => say((e as Error).message, undefined, { ms: 5000 });

/** A ready-made deck before it is taken: its commander as printed in it. */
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
      nav(deckTo(await decks.create({ name: p.name, leaders: f.leaders, cards: f.cards, from: { name: p.name, set: p.set, ...(p.kind ? { kind: p.kind } : {}) }, shelf: p.kind ? 'other' : 'precons' })), { replace: true });
    } catch (e) { trouble(e); setBusy(false); }
  };
  return (
    <Modal narrow onClose={onClose}>
      <div className="precon-sheet">
        {p.leaders.length > 0 && <div className="precon-faces">{p.leaders.map((l, i) => <span key={l}>{faces[i] ? <img src={faces[i]!} alt={l} /> : <b className="card-back" />}</span>)}</div>}
        <h2>{p.name}</h2>
        <p className="muted mid-line">{p.kind ? <>{p.kind} <ManaCost cost={manaOf(p)} /></> : p.leaders.join(' and ')}</p>
        <p className="small muted mid-line">{p.set}, {p.date.slice(0, 4)}</p>
        <button type="button" className="btn primary wide-btn" disabled={busy} onClick={() => void take()}>{busy ? 'Fetching its cards…' : 'Add this deck'}</button>
      </div>
    </Modal>
  );
}

const manaOf = (p: Precon) => (p.colors ? [...p.colors].map((c) => `{${c}}`).join('') : '{C}');

/** Every official Commander deck, the newest first (a Collector.s Edition only when it is looked for), or by a part of its name, its commander or its set. `side`: the ones for other ways to play, and a list of one's own. */
function Precons({ side }: { side?: boolean }) {
  const [all, setAll] = useState<Precon[] | null>(null);
  const [q, setQ] = useState(useSearchParams()[0].get('find') ?? '');
  const [open, setOpen] = useState<Precon | null>(null);
  useEffect(() => { (side ? sideDecks() : precons()).then(setAll).catch(trouble); }, [side]);
  const shown = useMemo(() => { if (!q.trim()) return all?.filter((p) => !/Collector.s Edition/.test(p.name)); const fits = matcher(q); return all?.filter((p) => fits(`${p.name} ${p.kind ?? ''} ${p.leaders.join(' ')} ${p.set} ${p.date.slice(0, 4)}`)); }, [all, q]);
  const years = useMemo(() => { const m = new Map<string, Precon[]>(); for (const p of shown ?? []) { const y = p.date.slice(0, 4); m.set(y, [...(m.get(y) ?? []), p]); } return [...m]; }, [shown]);
  return (
    <main className="page new-deck precons">
      <Link to={partTo(side ? 'other' : 'precons')} replace className="back-link">‹ {side ? 'Other formats' : 'Precons'}</Link>
      <h1>{side ? 'Add a deck' : 'Add a precon'}</h1>
      {side && <div className="lead-acts"><Link className="btn" to={`${HERE}?way=list&to=other`}><i className="ink" data-ico="list" aria-hidden />Paste a list</Link></div>}
      <label className="find-box"><i className="ink" data-ico="search" aria-hidden /><input className="input" type="search" value={q} placeholder={side ? 'Deck, kind or set' : 'Deck, commander or set'} aria-label={side ? 'Deck, kind or set' : 'Deck, commander or set'} autoCorrect="off" enterKeyHint="search" onChange={(e) => setQ(e.target.value)} /></label>
      {shown?.length === 0 && <None ico="search">No deck by that name</None>}
      {years.map(([y, ps]) => (
        <section key={y}>
          <h2 className="sec-head">{y}</h2>
          <div className="rows">
            {ps.map((p) => (
              <button key={p.name + p.set} type="button" className="deck-row precon" onClick={() => setOpen(p)}>
                <span><strong>{p.name}</strong><span className="small muted">{p.kind ?? p.leaders.map((l) => l.split(',')[0]).join(' and ')}</span></span>
                <ManaCost cost={manaOf(p)} />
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
function Pasted({ other }: { /** For another way to play: nobody has to lead it, and no size is expected. */ other?: boolean }) {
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
      setLeader(other ? [] : f.leaders.length ? f.leaders : able.length === 1 ? [able[0].id] : []);
      setName(f.name ?? '');
      setGot(f);
      window.scrollTo({ top: 0 });
    } catch (e) { trouble(e); } finally { setBusy(false); }
  };
  if (!got) return (
    <main className="page has-footer new-deck">
      <Link to={other ? `${HERE}?way=other` : HERE} replace className="back-link">‹ {other ? 'Add a deck' : 'New deck'}</Link>
      <h1>Paste a list</h1>
      <textarea className="input list-in" value={text} onChange={(e) => setText(e.target.value)} aria-label="The list" spellCheck={false} autoCorrect="off" autoCapitalize="off" placeholder={'1 Sol Ring\n1 Arcane Signet (C21) 235\n36 Forest'} />
      <div className="footer-bar"><div className="footer-inner">
        <button type="button" className="btn primary wide-btn" disabled={busy || !lines} onClick={() => void look()}>{busy ? 'Finding the cards…' : lines ? `Find ${lines === 1 ? 'the card' : `these ${lines} cards`}` : 'Find the cards'}</button>
      </div></div>
    </main>
  );
  const chosen = got.of.get(leader[0]), able = other ? [] : got.cards.filter((c) => canLead(got.of.get(c.id))), face = got.cards.find((c) => c.id === leader[0])?.pick?.image ?? chosen?.images.normal ?? null;
  const save = async () => {
    setBusy(true);
    await decks.create({ name: name.trim() || chosen?.name || 'My deck', leaders: leader, cards: got.cards, shelf: other ? 'other' : 'decks' }).then((id) => nav(deckTo(id), { replace: true })).catch((e) => { trouble(e); setBusy(false); });
  };
  const n = countOf(got);
  return (
    <main className="page has-footer new-deck">
      <Light src={face} colors={chosen?.colorIdentity} />
      <button type="button" className="back-link" onClick={() => setGot(null)}>‹ The list</button>
      {leader.length ? (
        <section className="lead">
          <OnMold lit={Math.min(100, n)} burn={flamesOf([...new Set(leader.flatMap((l) => got.of.get(l)?.colorIdentity ?? []))])}><span className="lead-card"><Stack art={face} n={n} /></span></OnMold>
          <h1>{leader.map((l) => got.of.get(l)?.name).join(' and ')}</h1>
          <p className="muted">{standing(n)}</p>
          {able.length > 1 && <button type="button" className="btn ghost sm" onClick={() => setLeader([])}>Another commander</button>}
        </section>
      ) : (
        <section className="lead first found">
          <h1>{able.length ? 'Who leads the deck?' : other ? standing(n, n) : standing(n)}</h1>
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
      .then((id) => nav(deckTo(id), { replace: true })).catch((e) => { trouble(e); setBusy(false); });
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
  const asked = useSearchParams()[0], way = asked.get('way');
  if (way === 'precon') return <Precons />;
  if (way === 'other') return <Precons side />;
  if (way === 'list') return <Pasted other={asked.get('to') === 'other'} />;
  if (way === 'cards') return <Bare />;
  return (
    <main className="page new-deck">
      <Link to={partTo('decks')} className="back-link">‹ Decks</Link>
      <section className="lead first">
        <OnMold><span className="lead-card"><Stack art={null} /></span></OnMold>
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
