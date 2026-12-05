import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { put, useCollection, useDoc } from '../hub/db';
import { GROCERY_DEFAULTS, groceryFor, SECTIONS } from './grocery';
import { dealAll, DEFAULT_PORTIONS, dishKey, HISTORY_WEEKS, mealFor, pick, pickIn, PICKS, PREF_DEFAULTS, thisWeek, type Meal, type MealPrefs, type MealWeek } from './mealdata';
import { CUISINE_KEYS, MIX_STATS, searchDishes } from './mealmix';
import { recipeFor } from './mealrecipe';

interface CardProps {
  meal: Meal; liked: boolean; onLike: () => void; onSwap?: () => void; onHide?: () => void;
  picked?: boolean; onPick?: () => void; pickFull?: boolean;
  /** Short form for long lists: one summary line, details on demand. */
  compact?: boolean;
  /** Portions to cook of this meal (picked meals of a locked week). */
  portions?: number; onPortions?: (n: number) => void;
}

function MealCard({ meal, liked, onLike, onSwap, onHide, picked, onPick, pickFull, compact, portions, onPortions }: CardProps) {
  const [open, setOpen] = useState(false);
  const full = !compact || open;
  return (
    <div className={`panel meal-card ${picked ? 'picked' : ''} ${compact ? 'compact' : ''}`}>
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
        <span className="meal-title">
          {meal.cuisine && <span className="label">{meal.cuisine}</span>}
          <strong className="meal-name">{meal.name}</strong>
          {!full && <span className="small muted">{meal.carb} · {meal.veg}</span>}
        </span>
        <button className={`meal-like ${liked ? 'on' : ''}`} aria-label={liked ? 'Remove from favourites' : 'Save to favourites'} aria-pressed={liked} onClick={onLike}>{liked ? '♥' : '♡'}</button>
      </div>
      {full && (
        <dl className="meal-parts">
          <dt>Protein</dt><dd>{meal.protein}</dd>
          <dt>Carbs</dt><dd>{meal.carb}</dd>
          {meal.fat && <><dt>Fat</dt><dd>{meal.fat}</dd></>}
          <dt>Veggies</dt><dd>{meal.veg}</dd>
          <dt>Sauce</dt><dd>{meal.extra}</dd>
        </dl>
      )}
      {portions != null && onPortions && <PortionsControl portions={portions} onChange={onPortions} />}
      <div className="row">
        {onPick && (
          <button className={`btn sm ${picked ? 'primary' : ''} meal-pick`} aria-pressed={!!picked} disabled={!picked && pickFull} onClick={onPick}>
            {picked ? '✓ Picked' : 'Pick'}
          </button>
        )}
        {onSwap && !picked && <button className="btn sm" onClick={onSwap}>Swap</button>}
        {onHide && !picked && full && <button className="btn ghost sm" onClick={onHide}>Not for us</button>}
        <Link className="btn ghost sm" to={`/health/recipe/${encodeURIComponent(meal.id)}`}>Recipe</Link>
        {compact && <button className="btn ghost sm meal-more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Less ▴' : 'More ▾'}</button>}
      </div>
    </div>
  );
}

function PortionsControl({ portions, onChange, label = 'Portions' }: { portions: number; onChange: (n: number) => void; label?: string }) {
  return (
    <div className="row" style={{ gap: 10 }}>
      <span className="label">{label}</span>
      <div className="seg">
        {[2, 4, 6, 8].map((n) => <button key={n} className={n === portions ? 'on' : ''} aria-pressed={n === portions} onClick={() => onChange(n)}>{n}</button>)}
      </div>
      <span className="small faint">{portions / 2} meal{portions === 2 ? '' : 's'} for two</span>
    </div>
  );
}

/** What to buy for the week's picked meals, with items to tick off in the store. */
function GroceryList({ week, ids, prefs, savePrefs, own }: { week: MealWeek; ids: string[]; prefs: MealPrefs; savePrefs: (p: Partial<MealPrefs>) => void; own: number }) {
  const portions = prefs.portions ?? DEFAULT_PORTIONS;
  const per = week.portions ?? {};
  const total = ids.reduce((n, id) => n + (per[id] ?? portions), 0);
  const proteinG = prefs.proteinG ?? GROCERY_DEFAULTS.proteinG;
  const carbG = prefs.carbG ?? GROCERY_DEFAULTS.carbG;
  const items = useMemo(() => groceryFor(ids, { portions, per, proteinG, carbG }), [ids.join(), JSON.stringify(per), portions, proteinG, carbG]);
  const got = new Set(week.got ?? []);
  const done = items.filter((x) => got.has(x.key)).length;
  const toggle = (key: string) => void put('mealweeks', { ...week, got: got.has(key) ? [...got].filter((k) => k !== key) : [...got, key] });
  const grams = (v: string, fallback: number) => { const n = Math.round(Number(v)); return n > 0 && n < 2000 ? n : fallback; };

  return (
    <section className="grocery">
      <h2 className="news-head">Grocery list</h2>
      <p className="small muted" style={{ marginTop: 0 }}>
        For the app's {ids.length} meal{ids.length === 1 ? '' : 's'} at the portions set on each one above ({total} portions in all). Amounts are rounded up to what you'd buy.
      </p>
      <details className="grocery-amounts">
        <summary className="small">Weighed amounts: {proteinG} g protein and {carbG} g carbs per portion <span className="faint">▾</span></summary>
        <div className="row" style={{ gap: 12, marginTop: 10 }}>
          <label className="field" style={{ width: 150 }}>
            <span className="label">Protein (raw)</span>
            <input className="input" type="number" inputMode="numeric" min={20} max={600} defaultValue={proteinG} onBlur={(e) => savePrefs({ proteinG: grams(e.target.value, proteinG) })} />
          </label>
          <label className="field" style={{ width: 150 }}>
            <span className="label">Carbs (dry)</span>
            <input className="input" type="number" inputMode="numeric" min={10} max={400} defaultValue={carbG} onBlur={(e) => savePrefs({ carbG: grams(e.target.value, carbG) })} />
          </label>
        </div>
        <p className="small faint" style={{ margin: '8px 0 0' }}>Grams per portion, as your plan weighs them. Rice, pasta and grains are counted dry; potatoes, bread and tortillas scale from the same carb amount.</p>
      </details>

      {SECTIONS.map((sec) => {
        const rows = items.filter((x) => x.section === sec);
        if (!rows.length) return null;
        return (
          <div key={sec} className="grocery-section">
            <span className="label">{sec}</span>
            <ul className="panel grocery-items">
              {rows.map((x) => (
                <li key={x.key}>
                  <button type="button" className={`grocery-item ${got.has(x.key) ? 'got' : ''}`} aria-pressed={got.has(x.key)} onClick={() => toggle(x.key)}>
                    <span className="grocery-box" aria-hidden>{got.has(x.key) ? '✓' : ''}</span>
                    <span className="grocery-name">{x.name}</span>
                    <span className="grocery-amt">{x.amount}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <div className="row" style={{ justifyContent: 'space-between', marginTop: 10 }}>
        <span className="small muted">{done} of {items.length} in the cart</span>
        {done > 0 && <button className="btn ghost sm" onClick={() => void put('mealweeks', { ...week, got: [] })}>Uncheck all</button>}
      </div>
      <p className="small faint">Salt, pepper, cooking oil and water aren't listed. Check the cupboard before buying spices and pantry items; the amount shown is what the recipes use.{own > 0 && <> {own === 1 ? "Your own meal isn't" : "Your own meals aren't"} in the list: add what {own === 1 ? 'it needs' : 'they need'}.</>}</p>
    </section>
  );
}

/** "Our own meal" for the week, or an app dish found by name. */
function AddMeal({ onOwn, onDish, full }: { onOwn: (name: string) => void; onDish: (id: string) => void; full: boolean }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const matches = useMemo(() => (text.trim().length >= 3 ? searchDishes(text) : []), [text]);
  if (full) return null;
  if (!open) return <button className="btn ghost sm meal-add-btn" onClick={() => setOpen(true)}>+ Our own meal</button>;
  const done = () => { setText(''); setOpen(false); };
  return (
    <div className="panel stack meal-add" style={{ gap: 10 }}>
      <label className="field">
        <span className="label">Our own meal</span>
        <input className="input" autoFocus value={text} placeholder="e.g. Mom's chili" onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && text.trim()) { onOwn(text.trim()); done(); } }} />
      </label>
      <div className="row">
        <button className="btn primary sm" disabled={!text.trim()} onClick={() => { onOwn(text.trim()); done(); }}>Add it</button>
        <button className="btn ghost sm" onClick={done}>Cancel</button>
      </div>
      {matches.length > 0 && (
        <div className="stack" style={{ gap: 6 }}>
          <span className="small muted">Or one of the app's dishes, with its recipe:</span>
          {matches.map((id) => {
            const m = mealFor(id)!;
            return (
              <button key={id} type="button" className="meal-match" onClick={() => { onDish(id); done(); }}>
                <span className="label">{m.cuisine}</span>
                <span>{m.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** One meal idea per cuisine for a portioned plan; pick three for the week (from any deal, favourites or your own), then shop from the grocery list. */
export function HealthMeals() {
  const weeks = useCollection<MealWeek>('mealweeks');
  const [prefs, savePrefs, ready] = useDoc<MealPrefs>('mealprefs', PREF_DEFAULTS);
  // A week dealt before ideas came one per cuisine (five ideas) is filled up once with one idea from every cuisine it lacks.
  const filled = useRef(false);
  useEffect(() => {
    if (!weeks || !ready || filled.current) return;
    const wk = thisWeek();
    const cur = weeks.find((w) => w.id === wk);
    if (!cur || cur.locked || !cur.ids?.length || cur.ids.filter((id) => !!mealFor(id)).length * 2 >= CUISINE_KEYS.length) return;
    filled.current = true;
    const valid = cur.ids.filter((id) => !!mealFor(id));
    const have = new Set(valid.filter((id) => id.startsWith('m.')).map((id) => id.split('.')[1]));
    const avoid = [...cur.ids, ...(cur.picked ?? [])];
    const added: string[] = [];
    for (const ck of CUISINE_KEYS) {
      if (have.has(ck)) continue;
      const id = pickIn(prefs, ck, [...avoid, ...added]);
      if (id) added.push(id);
    }
    const order = (id: string) => (id.startsWith('m.') ? CUISINE_KEYS.indexOf(id.split('.')[1]) : -1);
    const next = [...valid, ...added].sort((a, b) => order(a) - order(b));
    void put('mealweeks', { ...cur, ids: next });
    const seen = [...new Set([...(prefs.shown.find((x) => x.week === wk)?.ids ?? []), ...next])];
    savePrefs({ shown: [...prefs.shown.filter((x) => x.week !== wk), { week: wk, ids: seen }].slice(-HISTORY_WEEKS) });
  }, [weeks, ready, prefs, savePrefs]);
  if (!weeks || !ready) return <main className="page"><div className="spinner" /></main>;
  const week = thisWeek();
  const current = weeks.find((w) => w.id === week);
  const ids = (current?.ids ?? []).filter((id) => !!mealFor(id));
  const picked = (current?.picked ?? []).filter((id) => !!mealFor(id));
  const own = current?.own ?? [];
  const total = picked.length + own.length;
  const locked = !!current?.locked && total === PICKS;
  const liked = new Set(prefs.liked);
  const doc = (patch: Partial<MealWeek>): MealWeek => ({ ...(current ?? {}), id: week, week, ids, picked, own, ...patch });
  const seenThisWeek = prefs.shown.find((s) => s.week === week)?.ids ?? [];
  const earlier = seenThisWeek.filter((id) => !ids.includes(id) && !picked.includes(id) && !!mealFor(id)).reverse();

  const saveWeek = (next: string[], p: Partial<MealPrefs> = {}) => {
    void put('mealweeks', doc({ ids: next }));
    // Everything dealt this week is remembered: it shows under "Earlier ideas" and won't come back within a year.
    const seen = [...new Set([...seenThisWeek, ...next])];
    const shown = [...prefs.shown.filter((s) => s.week !== week), { week, ids: seen }].slice(-HISTORY_WEEKS);
    savePrefs({ ...p, shown });
  };
  const deal = () => saveWeek(dealAll(prefs, [...ids, ...picked]));
  // A swap gives another dish of the same cuisine (older ideas: of another cuisine).
  const swap = (id: string, p: Partial<MealPrefs> = {}) => {
    const others = ids.filter((x) => x !== id);
    const ck = id.startsWith('m.') ? id.split('.')[1] : null;
    const fresh = ck ? pickIn({ ...prefs, ...p }, ck, [...ids, ...picked]) : pick({ ...prefs, ...p }, ids.length, others, [id]).find((x) => !ids.includes(x));
    saveWeek(ids.map((x) => (x === id ? fresh ?? x : x)), p);
  };
  const setPicks = (nextPicked: string[], nextOwn: string[]) => {
    const full = nextPicked.length + nextOwn.length === PICKS;
    void put('mealweeks', doc({ picked: nextPicked, own: nextOwn, locked: full }));
    if (full) window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const togglePick = (id: string) => {
    if (picked.includes(id)) setPicks(picked.filter((x) => x !== id), own);
    else if (total < PICKS) setPicks([...picked, id], own);
  };
  const defPortions = prefs.portions ?? DEFAULT_PORTIONS;
  const setPortions = (id: string, n: number) => void put('mealweeks', doc({ portions: { ...(current?.portions ?? {}), [id]: n } }));
  const pickProps = (id: string) => (locked ? {} : { picked: picked.includes(id), onPick: () => togglePick(id), pickFull: total >= PICKS });
  const toggleLike = (id: string) => savePrefs({ liked: liked.has(id) ? prefs.liked.filter((x) => x !== id) : [...prefs.liked, id] });
  const favourites = prefs.liked.map((id) => mealFor(id)).filter((x): x is Meal => !!x);
  const hiddenCount = new Set(prefs.hidden.map(dishKey)).size;
  const weekLabel = new Date(`${week}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Meal ideas</h1></div>
      {!locked && (
        <p className="small muted" style={{ marginTop: 0 }}>
          Every idea is put together fresh: a protein and a carb to weigh to your plan's amounts, a sauce, a fat source and vegetables, all from one cuisine.
          One idea per cuisine: pick {PICKS} for the week from them (Swap gives another dish of the same cuisine, New ideas a whole new set), from Favourites, or add your own. With {PICKS}, they lock in; then set the portions of each and the grocery list follows.
        </p>
      )}

      {locked ? (
        <>
          <div className="row" style={{ justifyContent: 'space-between', margin: '6px 0 10px' }}>
            <span className="label">This week's meals · from {weekLabel}</span>
            <button className="btn sm" onClick={() => void put('mealweeks', doc({ locked: false }))}>Change picks</button>
          </div>
          <div className="stack" style={{ gap: 10 }}>
            {picked.map((id) => <MealCard key={id} meal={mealFor(id)!} liked={liked.has(id)} onLike={() => toggleLike(id)} portions={current?.portions?.[id] ?? defPortions} onPortions={(n) => setPortions(id, n)} />)}
            {own.map((name, i) => (
              <div key={i} className="panel meal-card">
                <span className="meal-title"><span className="label">Our own</span><strong className="meal-name">{name}</strong></span>
              </div>
            ))}
          </div>
          {picked.length > 0
            ? <GroceryList week={doc({})} ids={picked} prefs={prefs} savePrefs={savePrefs} own={own.length} />
            : <p className="small muted" style={{ marginTop: 16 }}>All three are your own meals this week, so there's no grocery list from the app.</p>}
        </>
      ) : (
        <>
          <div className={`meal-pickbar ${total ? 'some' : ''}`}>
            <span>Your {PICKS} for the week</span>
            {total === PICKS
              ? <button className="btn primary sm" onClick={() => void put('mealweeks', doc({ locked: true }))}>Done</button>
              : <strong>{total}/{PICKS}</strong>}
          </div>
          {total > 0 && (
            <ul className="panel chosen-list">
              {picked.map((id) => {
                const m = mealFor(id)!;
                return (
                  <li key={id}>
                    <span className="chosen-name"><span className="label">{m.cuisine}</span>{m.name}</span>
                    <Link className="btn ghost sm" to={`/health/recipe/${encodeURIComponent(id)}`}>Recipe</Link>
                    <button className="chosen-x" aria-label={`Remove ${m.name}`} onClick={() => togglePick(id)}>×</button>
                  </li>
                );
              })}
              {own.map((name, i) => (
                <li key={`own${i}`}>
                  <span className="chosen-name"><span className="label">Our own</span>{name}</span>
                  <button className="chosen-x" aria-label={`Remove ${name}`} onClick={() => setPicks(picked, own.filter((_, j) => j !== i))}>×</button>
                </li>
              ))}
            </ul>
          )}
          <AddMeal full={total >= PICKS} onOwn={(name) => setPicks(picked, [...own, name])} onDish={(id) => setPicks([...picked, id], own)} />

          {ids.length === 0 ? (
            <div className="meal-empty">
              <button className="btn primary meal-deal" onClick={deal}>Get this week's ideas</button>
            </div>
          ) : (
            <>
              <div className="row" style={{ justifyContent: 'space-between', margin: '18px 0 10px' }}>
                <span className="label">{ids.length} ideas · week from {weekLabel}</span>
                <button className="btn sm" onClick={deal}>New ideas</button>
              </div>
              <div className="stack" style={{ gap: 10 }}>
                {ids.map((id) => (
                  <MealCard key={id} meal={mealFor(id)!} liked={liked.has(id)} onLike={() => toggleLike(id)} onSwap={() => swap(id)}
                    onHide={() => swap(id, { hidden: [...prefs.hidden, id], liked: prefs.liked.filter((x) => x !== id) })} compact {...pickProps(id)} />
                ))}
              </div>
              {earlier.length > 0 && (
                <details className="meal-earlier">
                  <summary className="label">Earlier ideas this week ({earlier.length}) ▾</summary>
                  <div className="stack" style={{ gap: 10, marginTop: 10 }}>
                    {earlier.map((id) => <MealCard key={id} meal={mealFor(id)!} liked={liked.has(id)} onLike={() => toggleLike(id)} compact {...pickProps(id)} />)}
                  </div>
                </details>
              )}
            </>
          )}
        </>
      )}

      <h2 style={{ margin: '24px 0 8px' }}>Favourites</h2>
      {favourites.length === 0 && <p className="muted small">Tap ♡ on an idea you liked to keep it here.</p>}
      <div className="stack" style={{ gap: 10 }}>
        {favourites.map((meal) => <MealCard key={meal.id} meal={meal} liked onLike={() => toggleLike(meal.id)} {...pickProps(meal.id)} />)}
      </div>

      <p className="small muted" style={{ marginTop: 20 }}>
        {MIX_STATS.cuisines} cuisines, about {(Math.round(MIX_STATS.dishes / 100) * 100).toLocaleString()} dishes, and with fat sources and vegetable mixes over {Math.floor(MIX_STATS.combos / 1e6).toLocaleString()} million combinations{hiddenCount ? ` · ${hiddenCount} marked not for us` : ''}.
        {hiddenCount > 0 && <> <button className="btn ghost sm" onClick={() => { if (confirm('Bring back every idea marked "Not for us"?')) savePrefs({ hidden: [] }); }}>Bring them back</button></>}
      </p>
    </main>
  );
}

/** A meal idea's recipe, step by step, for two. */
export function MealRecipe() {
  const { id = '' } = useParams();
  const [prefs, savePrefs] = useDoc<MealPrefs>('mealprefs', PREF_DEFAULTS);
  const weeks = useCollection<MealWeek>('mealweeks');
  const mealId = decodeURIComponent(id);
  // A meal picked for this week uses (and sets) its own portions; any other recipe the default.
  const wk = weeks?.find((w) => w.id === thisWeek());
  const inWeek = !!wk?.picked?.includes(mealId);
  const portions = (inWeek ? wk?.portions?.[mealId] : undefined) ?? prefs.portions ?? DEFAULT_PORTIONS;
  const setPortions = (n: number) => (inWeek && wk ? void put('mealweeks', { ...wk, portions: { ...(wk.portions ?? {}), [mealId]: n } }) : savePrefs({ portions: n }));
  const r = recipeFor(mealId, portions);
  if (!r) {
    return (
      <main className="page" style={{ maxWidth: 760 }}>
        <Link to="/health/meals" className="back-link">‹ Meals</Link>
        <p className="muted">This idea no longer exists.</p>
      </main>
    );
  }
  const { meal } = r;
  return (
    <main className="page recipe-page" style={{ maxWidth: 760 }}>
      <Link to="/health/meals" className="back-link">‹ Meals</Link>
      <div className="recipe-head">
        {meal.cuisine && <span className="label">{meal.cuisine}</span>}
        <h1>{meal.name}</h1>
        <span className="small muted">About {r.minutes} min · makes {portions} portions ({portions / 2} meal{portions === 2 ? '' : 's'} for two)</span>
      </div>
      <div className="row" style={{ gap: 10, margin: '10px 0 2px' }}>
        <span className="label">Portions</span>
        <div className="seg">
          {[2, 4, 6, 8].map((n) => <button key={n} className={n === portions ? 'on' : ''} aria-pressed={n === portions} onClick={() => setPortions(n)}>{n}</button>)}
        </div>
      </div>

      <h2 className="news-head">Ingredients</h2>
      <div className="panel recipe-ingredients">
        {r.ingredients.map((g) => (
          <div key={g.label}>
            <span className="label">{g.label}</span>
            <ul>{g.items.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        ))}
      </div>

      <h2 className="news-head">Steps</h2>
      <ol className="recipe-steps">
        {r.steps.map((s, i) => (
          <li key={i}>
            <span className="recipe-num">{i + 1}</span>
            <div><strong>{s.title}</strong><p>{s.text}</p></div>
          </li>
        ))}
      </ol>
    </main>
  );
}
