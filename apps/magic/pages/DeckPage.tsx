import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Gone } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { ask, askText, say } from '../../../shared/say';
import { PARTS, partTo, priced } from '../collection';
import { ArtPicker } from '../components/ArtPicker';
import { useCopy } from '../components/Copy';
import { Light, Stack } from '../components/Deck';
import { Forged } from '../components/Forged';
import { DeckLands } from '../components/DeckLands';
import { DeckCards } from '../components/DeckCards';
import { DeckCardSheet } from '../components/DeckCardSheet';
import { Disc } from '../components/Disc';
import { doorTo } from '../components/Door';
import { OnTable } from '../components/TableTop';
import { Themes, ThemeSheet } from '../components/Themes';
import { Title } from '../components/Title';
import { Turn } from '../components/Turn';
import { RateNote } from '../components/Prints';
import { Tools } from '../components/Offers';
import { decks, faceOf, forging, isBasic, pictureOf, shelfOf, standing, type Opened, type Shelf } from '../decks';
import { wakeKeyboard } from '../keyboard';
import { money, useRate } from '../money';
import { usePrices } from '../prices';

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

  const whole = x.count > 0 && (place === 'decks' || deck.from ? x.count >= x.size : false);
  const add = <Disc to={`/magic/collection/deck/${id}/add`} onClick={wakeKeyboard} ico="plus" name="Add" say={`Add cards to ${deck.name}`} />;
  const copy = <Disc ico="list" name={list.copied ? 'Copied' : 'Copy'} say="Copy the list" onClick={list.copy} disabled={!x.count} />;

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
        <Title of={deck.name}>{deck.name}</Title>
        <p className="muted">{[standing(x.count, x.size), known && x.count > 0 && money(worth.usd)].filter(Boolean).join(', ')}</p>
        <Themes tags={deck.tags} onOpen={() => setThemes(true)} />
        <Crown pic={face && <img src={face} alt="" />} name={deck.name} note={String(x.count)} />
      </section>
      {inForge ? <>
        <Tools x={x} />
        <div className="lead-acts"><button type="button" className="btn" onClick={() => setLands(true)}>{basics ? <><b className="land-n">{basics}</b>{basics === 1 ? 'basic land' : 'basic lands'}</> : 'Basic lands'}</button></div>
      </> : <div className="discs">
        {/* What comes next is in the middle: more cards, and once it is whole, to play it or to take it along. */}
        {whole ? add : copy}
        {play ? <Disc big href={play} ico="play" name="Play" say={`Play ${deck.name}`} lit={1} tone="done" />
          : whole ? <Disc big ico="upload" name="Export" say="Export to ManaBox" onClick={list.share} lit={1} tone="done" />
            : <Disc big to={`/magic/collection/deck/${id}/add`} onClick={wakeKeyboard} ico="plus" name="Add cards" lit={Math.min(1, x.count / Math.max(1, x.size))} />}
        {whole && !play ? copy : <Disc ico="upload" name="Export" say="Export to ManaBox" onClick={list.share} disabled={!x.count} />}
      </div>}
      <DeckCards x={x} onOpen={setOpen} />
      <h2 className="sec-head">Settings</h2>
      <section className="settings">
        <div className="rows">
          <button type="button" className="opt-row" onClick={() => void rename()}><span>Name</span><em>{deck.name}</em><i className="go" aria-hidden /></button>
          <button type="button" className="opt-row" onClick={() => setArt(true)}><span>Picture</span><em>{deck.art ? deck.art.label : leader ? 'The commander' : 'None'}</em><i className="go" aria-hidden /></button>
          {(inForge || play) && x.count > 0 && <button type="button" className="opt-row" onClick={list.copy}><span>The list</span><em>{list.copied ? 'Copied' : 'Copy'}</em><i className="go" aria-hidden /></button>}
          {inForge && x.count > 0 && <button type="button" className="opt-row" onClick={list.share}><span>ManaBox</span><em>Export</em><i className="go" aria-hidden /></button>}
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
      <Forged x={x} />
    </main>
  );
}
