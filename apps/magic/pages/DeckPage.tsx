import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Gone } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { ask, askText, say } from '../../../shared/say';
import { PARTS, partTo, priced } from '../collection';
import type { Card } from '../api';
import { CATEGORIES } from '../cards';
import { ArtPicker } from '../components/ArtPicker';
import { useCopy } from '../components/Copy';
import { Light, Stack } from '../components/Deck';
import { DeckLands } from '../components/DeckLands';
import { DeckCardSheet } from '../components/DeckCardSheet';
import { Disc } from '../components/Disc';
import { doorTo } from '../components/Door';
import { FEW, Ledge } from '../components/Rounds';
import { OnTable } from '../components/TableTop';
import { Themes, ThemeSheet } from '../components/Themes';
import { Turn } from '../components/Turn';
import { RateNote } from '../components/Prints';
import { Tools } from '../components/Offers';
import { decks, faceOf, forging, isBasic, pictureOf, shelfOf, standing, type DeckCard, type Opened, type Shelf } from '../decks';
import { wakeKeyboard } from '../keyboard';
import { money, useRate } from '../money';
import { usePrices } from '../prices';

/** One type of card on its ledge, each as the printing in the deck. */
function Kind({ name, x, cards, onOpen }: { name: string; x: Opened; cards: DeckCard[]; onOpen: (id: string) => void }) {
  const [n, setN] = useState(FEW);
  const shown = cards.slice(0, n).flatMap((c): Card[] => { const k = x.of.get(c.id); return k ? [{ ...k, images: { ...k.images, normal: pictureOf(x.deck, c.id, x.of) } }] : []; });
  const many = new Map(cards.map((c) => [c.id, c.n]));
  return <Ledge kind="deck-ledge" cards={shown} total={cards.length} n={cards.reduce((a, c) => a + c.n, 0)} name={name} badge={(c) => (many.get(c.id)! > 1 ? String(many.get(c.id)) : undefined)} more={() => setN(n + 36)} onOpen={(c) => onOpen(c.id)} />;
}

/** One of your decks: what it holds by type, more cards, its list, its name and picture. */
export default function DeckPage() {
  const id = useParams().id!;
  const nav = useNavigate();
  const [x, setX] = useState<Opened | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [art, setArt] = useState(false), [lands, setLands] = useState(false), [themes, setThemes] = useState(false);
  const load = useCallback(() => decks.open(id).then(setX).catch((e: Error) => setError(e.message)), [id]);
  useEffect(() => { void load(); window.addEventListener('stm:projects', load); return () => window.removeEventListener('stm:projects', load); }, [load]);
  const cards = useMemo(() => (x ? priced(x) : undefined), [x]);
  const list = useCopy(x?.deck);
  const prices = usePrices(cards);
  useRate();

  if (error) return <Gone to="/magic/collection?of=decks" back="Decks" ico="cards">{error}</Gone>;
  if (!x) return <main className="page"><div className="spinner" /></main>;
  const { deck } = x, face = faceOf(x), leader = x.of.get(deck.leaders[0]);
  const inForge = forging(deck), back = inForge ? '/magic/projects' : partTo(shelfOf(deck));
  const place = shelfOf(deck), basics = deck.cards.filter(isBasic).reduce((n, c) => n + c.n, 0), worth = prices.worth(priced(x)), known = !worth.open || worth.usd > 0;
  const play = place !== 'other' && x.count === x.size && leader ? doorTo(`d${id}`) : null;

  const rename = async () => {
    const was = deck.name, name = (await askText('Rename the deck', { label: 'Deck name', value: was }))?.trim();
    if (!name || name === was) return;
    await decks.rename(id, name).then(load).then(() => say(`Now called ${name}`, () => decks.rename(id, was).then(load))).catch((e: Error) => say(e.message));
  };
  const remove = async () => {
    if (!await ask(`Delete “${deck.name}”?`, { yes: 'Delete', body: 'Its list and printings go with it. This cannot be undone.', danger: true })) return;
    await decks.remove(id).then(() => nav(back, { replace: true })).catch((e: Error) => say(e.message));
  };
  return (
    <main className="page project-page deck-page">
      <Light src={face} colors={x.colors} />
      <Link to={back} className="back-link">‹ {inForge ? 'Forge' : PARTS.find(([p]) => p === place)![1]}</Link>
      <section className="lead">
        <OnTable colors={x.colors} lit={Math.min(100, x.count)} done={x.count === x.size}><Turn className="lead-card" enter={-38} label={leader ? `Read ${leader.name}` : 'Choose a picture'} onTap={() => (leader ? setOpen(leader.id) : setArt(true))}><Stack art={face} behind={deck.leaders.slice(1).map((l) => pictureOf(deck, l, x.of))} n={x.count} /></Turn></OnTable>
        <h1>{deck.name}</h1>
        <p className="muted">{[standing(x.count, x.size), known && x.count > 0 && money(worth.usd)].filter(Boolean).join(', ')}</p>
        <Themes tags={deck.tags} onOpen={() => setThemes(true)} />
        <Crown pic={face && <img src={face} alt="" />} name={deck.name} note={String(x.count)} />
      </section>
      {inForge ? <>
        <Tools x={x} />
        <div className="lead-acts"><button type="button" className="btn" onClick={() => setLands(true)}>{basics ? <><b className="land-n">{basics}</b>{basics === 1 ? 'basic land' : 'basic lands'}</> : 'Basic lands'}</button></div>
      </> : <div className="discs">
        <Disc ico="list" name={list.copied ? 'Copied' : 'Copy'} say="Copy the list" onClick={list.copy} disabled={!x.count} />
        {play ? <Disc big href={play} ico="play" name="Play" say={`Play ${deck.name}`} lit={1} tone="done" />
          : <Disc big to={`/magic/collection/deck/${id}/add`} onClick={wakeKeyboard} ico="plus" name="Add cards" lit={Math.min(1, x.count / Math.max(1, x.size))} tone={x.count === x.size ? 'done' : ''} />}
        <Disc ico="upload" name="Export" say="Export to ManaBox" onClick={list.share} disabled={!x.count} />
      </div>}
      {play && <div className="lead-acts"><Link className="btn" to={`/magic/collection/deck/${id}/add`} onClick={wakeKeyboard}><i className="ink" data-ico="plus" aria-hidden />Add cards</Link></div>}
      <div className="ledges">
        {CATEGORIES.map((cat) => { const cs = deck.cards.filter((c) => c.cat === cat); return cs.length > 0 && <Kind key={cat} name={cs.length === 1 && cs[0].n === 1 ? ONE[cat] ?? cat.slice(0, -1).toLowerCase() : cat.toLowerCase()} x={x} cards={cs} onOpen={setOpen} />; })}
      </div>
      <h2 className="sec-head">Settings</h2>
      <section className="settings">
        <div className="rows">
          <button type="button" className="opt-row" onClick={() => void rename()}><span>Name</span><em>{deck.name}</em><i className="go" aria-hidden /></button>
          <button type="button" className="opt-row" onClick={() => setArt(true)}><span>Picture</span><em>{deck.art ? deck.art.label : leader ? 'The commander' : 'None'}</em><i className="go" aria-hidden /></button>
          {inForge && x.count > 0 && <>
            <button type="button" className="opt-row" onClick={list.copy}><span>The list</span><em>{list.copied ? 'Copied' : 'Copy'}</em><i className="go" aria-hidden /></button>
            <button type="button" className="opt-row" onClick={list.share}><span>ManaBox</span><em>Export</em><i className="go" aria-hidden /></button>
          </>}
          {!inForge && <label className="opt-row"><span>Stands with</span><select value={place} aria-label="Where it stands in your collection" onChange={(e) => void decks.stand(id, e.target.value as Shelf).then(load).then(() => say('Moved')).catch((e: Error) => say(e.message))}><option value="decks">Decks</option><option value="precons">Precons</option><option value="other">Other formats</option></select><i className="go" aria-hidden /></label>}
        </div>
        {deck.from && <p className="small muted mid-line">{deck.from.name === deck.name ? '' : `${deck.from.name}, `}{deck.from.set}{deck.from.kind ? `, ${deck.from.kind.toLowerCase().replace('dandân', 'Dandân')}` : ''}</p>}
        <button type="button" className="btn danger ghost" onClick={() => void remove()}>Delete deck</button>
      </section>
      {x.count > 0 && <div className="worth-note"><RateNote also={worth.none ? `${worth.none} card${worth.none === 1 ? ' has' : 's have'} no price.` : undefined} /></div>}
      {open && <DeckCardSheet x={x} id={open} onChanged={load} onClose={() => setOpen(null)} />}
      {themes && <ThemeSheet tags={deck.tags} leaders={deck.leaders.flatMap((l) => x.of.get(l) ?? [])} also={deck.idea ? [deck.idea.name.replace(/[“”]/g, '')] : []} save={(t) => decks.setTags(id, t).then(load)} onClose={() => setThemes(false)} />}
      {lands && <DeckLands x={x} onChanged={load} onClose={() => setLands(false)} />}
      {art && <ArtPicker title="The deck’s picture" commander={leader ?? null} art={deck.art} onPick={(a) => void decks.setArt(id, a).then(load).catch((e: Error) => say(e.message))} onClose={() => setArt(false)} />}
    </main>
  );
}
const ONE: Record<string, string> = { Sorceries: 'sorcery', Other: 'other' };
