import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Gone, None, Trouble, Wait } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { ask, say } from '../../../shared/say';
import { Light } from '../components/Deck';
import { Forged } from '../components/Forged';
import { benchNote, byShare, Chips, Offers, useBench } from '../components/Offers';
import { decks, faceOf, standing } from '../decks';
import { frontOf, planOf, type Theme } from '../edhrec';
import { allThemes, binsOf, fillUp, ideasFor, look, NEEDS, readUp, RECIPES, type Bin, type Idea, type Offer } from '../ideas';

/** From a few words to an idea: what is typed, what decks of this commander are often about, and the recipes. */
function Ideas({ leaders, was, onPick, onBack }: { leaders: string[]; was?: Idea | null; onPick: (i: Idea) => void; onBack?: () => void }) {
  const [text, setText] = useState('');
  const [themes, setThemes] = useState<Theme[]>([]);
  const [often, setOften] = useState<Theme[]>([]);
  const names = leaders.join('|');
  useEffect(() => { let alive = true; void allThemes().then((t) => alive && setThemes(t)).catch(() => {}); if (names) void planOf(names.split('|')).then((p) => alive && setOften(p?.themes.slice(0, 8) ?? [])).catch(() => {}); return () => { alive = false; }; }, [names]);
  const q = text.trim(), found = useMemo(() => ideasFor(q, themes), [q, themes]);
  const note = (i: Idea) => (i.kind === 'recipe' ? RECIPES.find((r) => r.slug === i.slug)!.note : i.kind === 'theme' ? `${(themes.find((t) => t.slug === i.slug)?.n ?? 0).toLocaleString()} decks` : 'Every card that speaks of it');
  const Row = ({ i }: { i: Idea }) => <button type="button" className="deck-row idea" onClick={() => onPick(i)}><span><strong>{i.name}</strong><span className="small muted">{note(i)}</span></span><i className="go" aria-hidden /></button>;
  return (
    <>
      <label className="find-box"><i className="ink" data-ico="bulb" aria-hidden /><input className="input" type="search" value={text} placeholder="Mini-games, dragons, chaos…" aria-label="What should the deck be about?" autoCorrect="off" enterKeyHint="done" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && q) onPick(found[0] ?? { kind: 'words', name: q }); }} /></label>
      {q ? <div className="rows ideas">{found.map((i) => <Row key={`${i.kind}${i.name}`} i={i} />)}{q.length > 2 && <Row i={{ kind: 'words', name: `“${q}”` }} />}</div> : <>
        {onBack && was && <div className="lead-acts"><button type="button" className="btn" onClick={onBack}>Stay with {was.name}</button></div>}
        <h2 className="sec-head">Ideas</h2>
        <div className="rows ideas">{RECIPES.map((r) => <Row key={r.slug} i={{ kind: 'recipe', slug: r.slug, name: r.name }} />)}</div>
        {often.length > 0 && <><h2 className="sec-head">Often built with it</h2><div className="chips">{often.map((t) => <button key={t.slug} type="button" className="chip" onClick={() => onPick({ kind: 'theme', slug: t.slug, name: t.name })}>{t.name}</button>)}</div></>}
      </>}
    </>
  );
}

const left = new Map<string, { side: 'idea' | 'needs'; idea: string; need: string }>();

/** The deck’s idea in its parts, and what every deck needs beside it; at the end the Apprentice may finish it. */
export default function Apprentice() {
  const id = useParams().id!;
  const bench = useBench(id), { x, error, there, load } = bench;
  const [asking, setAsking] = useState(false);
  const [at, setAt] = useState(() => left.get(id) ?? { side: 'idea' as const, idea: '', need: 'mana' });
  const go = (to: Partial<typeof at>) => setAt((a) => { const next = { ...a, ...to }; left.set(id, next); return next; });
  const [parts, setParts] = useState<{ of: string; bins: Bin[]; asks?: [string, string][]; whose?: string } | 'error' | null>(null);
  const [lists, setLists] = useState<Record<string, Offer[] | 'error'>>({});
  const [tries, setTries] = useState(0), [filling, setFilling] = useState(false);
  const idea = x?.deck.idea, key = idea && JSON.stringify(idea), colors = x?.colors.join('') ?? '', led = x ? x.deck.leaders.length > 0 : false;
  const leaders = x?.deck.leaders.flatMap((l) => x.of.get(l)?.name ?? []).join('|') ?? '';
  useEffect(() => {
    if (!key || !led) return;
    let alive = true;
    setParts(null);
    binsOf(JSON.parse(key) as Idea, leaders.split('|'), colors.split('')).then((r) => alive && setParts({ of: key, ...r })).catch(() => alive && setParts('error'));
    return () => { alive = false; };
  }, [key, leaders, colors, led, tries]);
  const now = parts && parts !== 'error' ? parts : null;
  const names = now ? (now.asks ? now.asks.map(([n]) => n) : now.bins.map((b) => b.name)) : [];
  const part = names.includes(at.idea) ? at.idea : names[0] ?? '', need = NEEDS.find((n) => n.key === at.need)!;
  // One search at a time, when its list is looked at.
  const query = at.side === 'needs' ? need.ask : now?.asks?.find(([n]) => n === part)?.[1] ?? null;
  useEffect(() => {
    if (!query || !x) return;
    let alive = true;
    look(query, colors.split('')).then((os) => alive && setLists((l) => ({ ...l, [query]: os }))).catch(() => alive && setLists((l) => ({ ...l, [query]: 'error' })));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, colors, !x, tries]);
  const bin = at.side === 'idea' && !now?.asks ? now?.bins.find((b) => b.name === part) : null;
  const list = bin ? bin.offers : query ? lists[query] : undefined;
  const shown = useMemo(() => (Array.isArray(list) ? list : []), [list]);
  useEffect(() => { if (bin) void readUp(bin.offers).catch(() => {}); }, [bin]);

  if (error) return <Gone to="/magic/projects" back="Forge" ico="cards">{error}</Gone>;
  if (!x) return <main className="page"><div className="spinner" /></main>;
  const pick = (i: Idea) => { setAsking(false); setParts(null); go({ side: 'idea', idea: '' }); void decks.setIdea(id, i).then(load).catch((e: Error) => say(e.message)); };
  const has = (os: Offer[] | 'error' | undefined) => (Array.isArray(os) ? os.filter((o) => there.has(frontOf(o.name))).length : null);
  const lands = x.deck.cards.filter((c) => c.cat === 'Lands').reduce((n, c) => n + c.n, 0), open = x.size - x.count;

  const finish = async () => {
    if (!now || filling) return;
    if (!await ask(open === 1 ? 'Fill the last place?' : `Fill the other ${open} places?`, { yes: 'Fill them', body: 'With well-played cards for your idea, what every deck needs, and its lands. Nothing expensive, and you can take out whatever you don’t like.' })) return;
    setFilling(true);
    try {
      const own = colors.split('').filter(Boolean);
      const needs: Record<string, Offer[]> = {};
      for (const n of NEEDS) needs[n.key] = await look(n.ask, own);
      const bins: Bin[] = [];
      if (now.asks) for (const [name, q] of now.asks) bins.push({ key: name, name, offers: await look(q, own) });
      else {
        // The figures choose: what decks of this theme play most, whatever its type.
        const every = byShare(now.bins.filter((b) => !/land|newcards|manaartifacts/.test(b.key)).flatMap((b) => b.offers)).filter((o, i, all) => all.findIndex((y) => y.name === o.name) === i).slice(0, 150);
        const known = await readUp(every);
        bins.push({ key: 'all', name: 'All', offers: every.map((o) => known.get(o.id)!) });
      }
      const plan = fillUp(x.deck.cards.map((c) => ({ name: c.name, land: c.cat === 'Lands', n: c.n })), needs, bins, own.length, x.size);
      const back = await decks.addAll(id, plan.take.map((o) => o.card!), plan.basics);
      await load();
      say(`${plan.take.length + plan.basics} cards added`, () => back().then(load));
    } catch (e) { say((e as Error).message); } finally { setFilling(false); }
  };

  const choose = !idea || asking;
  return (
    <main className="page cards-page tool-page">
      <Light src={faceOf(x)} colors={x.colors} />
      <Link to={`/magic/projects/deck/${id}`} className="back-link">‹ {x.deck.name}</Link>
      <header className="round-head">
        <h1>{!led ? 'Apprentice' : choose ? 'What should it be about?' : idea.name}</h1>
        {!choose && <p className="small muted" data-roll>{standing(x.count, x.size)}</p>}
        <Crown name={choose ? 'Apprentice' : idea.name} note={standing(x.count, x.size)} />
        {!choose && led && <button type="button" className="btn ghost sm" onClick={() => setAsking(true)}>Another idea</button>}
      </header>
      {!led ? <None ico="crown">Choose who leads the deck first</None>
        : choose ? <Ideas leaders={leaders ? leaders.split('|') : []} was={idea} onPick={pick} onBack={idea ? () => setAsking(false) : undefined} />
          : <>
            <div className="seg two-ways" role="group" aria-label="What to look at">
              <button type="button" className={at.side === 'idea' ? 'on' : ''} aria-pressed={at.side === 'idea'} onClick={() => go({ side: 'idea' })}>The idea</button>
              <button type="button" className={at.side === 'needs' ? 'on' : ''} aria-pressed={at.side === 'needs'} onClick={() => go({ side: 'needs' })}>The foundation</button>
            </div>
            {at.side === 'idea' ? parts === 'error' ? <Trouble onRetry={() => setTries((t) => t + 1)}>The ideas aren’t loading right now.</Trouble> : !now || now.of !== key ? <Wait as="cards" n={6} />
              : !names.length ? <None ico="search">No deck in these colors is about that yet</None>
                : <Chips label="Parts of the idea" at={part} onPick={(k) => go({ idea: k })} all={names.map((n) => ({ key: n, name: n, note: bin || !now.asks ? now.bins.find((b) => b.name === n)?.offers.length : undefined }))} />
              : <Chips label="What every deck needs" at={need.key} onPick={(k) => go({ need: k })} all={NEEDS.map((n) => { const h = n.key === 'lands' ? lands : has(lists[n.ask]); return { key: n.key, name: n.name, note: h === null ? undefined : `${h} of about ${n.aim}`, full: h !== null && h >= n.aim }; })} />}
            {((at.side === 'idea' && names.length > 0 && now?.of === key) || at.side === 'needs') && (
              list === 'error' ? <Trouble onRetry={() => { setLists({}); setTries((t) => t + 1); }}>The cards aren’t loading right now.</Trouble>
                : !list ? <Wait as="cards" n={6} />
                  : !shown.length ? <None ico="search">No card for that in the deck’s colors</None>
                    : <>
                      {bin && <p className="small muted mid-line beside">{now?.whose === 'commander' ? 'From decks with this commander' : 'From decks in these colors'}</p>}
                      <Offers key={`${at.side}${part}${need.key}`} bench={bench} offers={shown} />
                    </>
            )}
            {open > 0 && now && <div className="tool-end"><button type="button" className="btn primary wide-btn" disabled={filling} onClick={() => void finish()}>{filling ? 'Choosing…' : open === 1 ? 'Fill the last place' : `Fill the other ${open}`}</button></div>}
          </>}
      <span className="sr-only" aria-live="polite">{benchNote(x)}</span>
      <Forged x={x} />
    </main>
  );
}
