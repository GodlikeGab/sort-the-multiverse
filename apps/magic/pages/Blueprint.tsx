import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Gone, None, Trouble, Wait } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { Light } from '../components/Deck';
import { Forged } from '../components/Forged';
import { benchNote, Chips, Offers, useBench } from '../components/Offers';
import { faceOf, standing } from '../decks';
import { inOrder, ORDERS, planOf, type Order, type Plan } from '../edhrec';
import { offered, readUp } from '../ideas';

/** Their drawers of one type, and what the usual deck and yours have of it. */
const KIND: Record<string, [usual: string, cat: string, name: string]> = {
  creatures: ['creature', 'Creatures', 'creatures'], instants: ['instant', 'Instants', 'instants'], sorceries: ['sorcery', 'Sorceries', 'sorceries'], utilityartifacts: ['artifact', 'Artifacts', 'artifacts'], manaartifacts: ['artifact', 'Artifacts', 'artifacts'],
  enchantments: ['enchantment', 'Enchantments', 'enchantments'], planeswalkers: ['planeswalker', 'Planeswalkers', 'planeswalkers'], battles: ['battle', 'Battles', 'battles'], utilitylands: ['land', 'Lands', 'lands'], lands: ['land', 'Lands', 'lands'],
};
/** Where each deck was left: a page comes back as it was. */
const left = new Map<string, { theme: string; order: Order; tag: string }>();

/** The commander's page at EDHREC, to choose from: its drawers, each card with what their decks say of it. */
export default function Blueprint() {
  const id = useParams().id!;
  const bench = useBench(id), { x, error } = bench;
  const [at, setAt] = useState(() => left.get(id) ?? { theme: '', order: 'theirs' as Order, tag: '' });
  const go = (to: Partial<typeof at>) => setAt((a) => { const next = { ...a, ...to }; left.set(id, next); return next; });
  const [got, setGot] = useState<{ theme: string; plan: Plan | null | 'error' } | null>(null);
  const [whole, setWhole] = useState<Plan | null>(null); // the page of all decks: only it names the themes
  const [tries, setTries] = useState(0);
  const leaders = x?.deck.leaders.flatMap((l) => x.of.get(l)?.name ?? []).join('|');
  useEffect(() => {
    if (!leaders) return;
    let alive = true;
    planOf(leaders.split('|'), at.theme || undefined).then((plan) => { if (!alive) return; setGot({ theme: at.theme, plan }); if (!at.theme) setWhole(plan); }).catch(() => alive && setGot({ theme: at.theme, plan: 'error' }));
    return () => { alive = false; };
  }, [leaders, at.theme, tries]);
  useEffect(() => { if (leaders && at.theme && !whole) void planOf(leaders.split('|')).then(setWhole).catch(() => {}); }, [leaders, at.theme, whole]);
  const plan = got && got.theme === at.theme && got.plan !== 'error' ? got.plan : null;
  const drawer = plan?.drawers.find((d) => d.tag === at.tag) ?? plan?.drawers.find((d) => d.tag === 'topcards') ?? plan?.drawers[0];
  const offers = useMemo(() => (drawer ? inOrder(drawer.cards, at.order).map(offered) : []), [drawer, at.order]);
  const rank = useMemo(() => new Map(drawer?.cards.map((c, i) => [c.id, i + 1])), [drawer]);
  useEffect(() => { void readUp(offers).catch(() => {}); }, [offers]); // so that a tap finds the card's text here

  if (error) return <Gone to="/magic/projects" back="Forge" ico="cards">{error}</Gone>;
  if (!x) return <main className="page"><div className="spinner" /></main>;
  const kind = drawer && KIND[drawer.tag], mine = kind ? x.deck.cards.filter((c) => c.cat === kind[1] && !x.deck.leaders.includes(c.id)).reduce((n, c) => n + c.n, 0) : 0;
  const lead = x.deck.leaders.map((l) => x.of.get(l)?.name).filter(Boolean).join(' and ');
  return (
    <main className="page cards-page tool-page">
      <Light src={faceOf(x)} colors={x.colors} />
      <Link to={`/magic/projects/deck/${id}`} className="back-link">‹ {x.deck.name}</Link>
      <header className="round-head">
        <h1>Blueprint</h1>
        <p className="small muted" data-roll>{standing(x.count, x.size)}</p>
        <Crown name="Blueprint" note={standing(x.count, x.size)} />
      </header>
      {!x.deck.leaders.length ? <None ico="crown">Choose who leads the deck first</None>
        : got?.plan === 'error' && got.theme === at.theme ? <Trouble onRetry={() => { setGot(null); setTries((t) => t + 1); }}>EDHREC isn’t loading right now.</Trouble>
          : !got || got.theme !== at.theme ? <Wait as="cards" n={6} />
            : !plan || !drawer ? <None ico="search">{`EDHREC has no page for ${lead} yet`}</None> : <>
              <div className="duo">
                <label><span>Theme</span><select value={at.theme} aria-label="Theme" onChange={(e) => go({ theme: e.target.value })}>
                  <option value="">{whole?.decks ? `All ${whole.decks.toLocaleString()} decks` : 'All decks'}</option>
                  {(whole?.themes ?? []).map((t) => <option key={t.slug} value={t.slug}>{`${t.name} (${t.n.toLocaleString()})`}</option>)}
                </select></label>
                <label><span>Order</span><select value={at.order} aria-label="Order" onChange={(e) => go({ order: e.target.value as Order })}>{ORDERS.map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select></label>
              </div>
              <Chips label="Parts of the page" at={drawer.tag} onPick={(tag) => { go({ tag }); }} all={plan.drawers.map((d) => ({ key: d.tag, name: d.name, note: d.cards.length }))} />
              {kind && plan.usual[kind[0]] !== undefined && <p className="small muted mid-line beside">{`${mine} ${kind[2]} in yours, ${plan.usual[kind[0]]} in the usual deck`}</p>}
              <Offers key={drawer.tag} bench={bench} offers={offers} place={(o) => `number ${rank.get(o.id)} of ${drawer.cards.length} under ${drawer.name}`} />
              <p className="small faint credit">Figures from <a href="https://edhrec.com" target="_blank" rel="noreferrer">EDHREC</a></p>
            </>}
      <span className="sr-only" aria-live="polite">{benchNote(x)}</span>
      <Forged x={x} />
    </main>
  );
}
