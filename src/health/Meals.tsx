import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { put, useCollection, useDoc } from '../hub/db';
import { GROCERY_DEFAULTS, groceryFor, SECTIONS } from './grocery';
import { DEFAULT_PORTIONS, dishKey, HISTORY_WEEKS, mealFor, pick, PICKS, PREF_DEFAULTS, thisWeek, type Meal, type MealPrefs, type MealWeek } from './mealdata';
import { MIX_STATS } from './mealmix';
import { recipeFor } from './mealrecipe';

const N = 5;

interface CardProps {
  meal: Meal; liked: boolean; onLike: () => void; onSwap?: () => void; onHide?: () => void;
  picked?: boolean; onPick?: () => void; pickFull?: boolean;
}

function MealCard({ meal, liked, onLike, onSwap, onHide, picked, onPick, pickFull }: CardProps) {
  return (
    <div className={`panel meal-card ${picked ? 'picked' : ''}`}>
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
        <span className="meal-title">
          {meal.cuisine && <span className="label">{meal.cuisine}</span>}
          <strong className="meal-name">{meal.name}</strong>
        </span>
        <button className={`meal-like ${liked ? 'on' : ''}`} aria-label={liked ? 'Remove from favourites' : 'Save to favourites'} aria-pressed={liked} onClick={onLike}>{liked ? '♥' : '♡'}</button>
      </div>
      <dl className="meal-parts">
        <dt>Protein</dt><dd>{meal.protein}</dd>
        <dt>Carbs</dt><dd>{meal.carb}</dd>
        {meal.fat && <><dt>Fat</dt><dd>{meal.fat}</dd></>}
        <dt>Veggies</dt><dd>{meal.veg}</dd>
        <dt>Sauce</dt><dd>{meal.extra}</dd>
      </dl>
      <div className="row">
        {onPick && (
          <button className={`btn sm ${picked ? 'primary' : ''} meal-pick`} aria-pressed={!!picked} disabled={!picked && pickFull} onClick={onPick}>
            {picked ? '✓ Picked' : 'Pick'}
          </button>
        )}
        {onSwap && !picked && <button className="btn sm" onClick={onSwap}>Swap</button>}
        {onHide && !picked && <button className="btn ghost sm" onClick={onHide}>Not for us</button>}
        <Link className="btn ghost sm" to={`/health/recipe/${encodeURIComponent(meal.id)}`}>Recipe</Link>
      </div>
    </div>
  );
}

function PortionsControl({ portions, onChange }: { portions: number; onChange: (n: number) => void }) {
  return (
    <div className="row" style={{ gap: 10 }}>
      <span className="label">Portions per meal</span>
      <div className="seg">
        {[2, 4, 6, 8].map((n) => <button key={n} className={n === portions ? 'on' : ''} aria-pressed={n === portions} onClick={() => onChange(n)}>{n}</button>)}
      </div>
    </div>
  );
}

/** What to buy for the week's picked meals, with items to tick off in the store. */
function GroceryList({ week, ids, prefs, savePrefs }: { week: MealWeek; ids: string[]; prefs: MealPrefs; savePrefs: (p: Partial<MealPrefs>) => void }) {
  const portions = prefs.portions ?? DEFAULT_PORTIONS;
  const proteinG = prefs.proteinG ?? GROCERY_DEFAULTS.proteinG;
  const carbG = prefs.carbG ?? GROCERY_DEFAULTS.carbG;
  const items = useMemo(() => groceryFor(ids, { portions, proteinG, carbG }), [ids.join(), portions, proteinG, carbG]);
  const got = new Set(week.got ?? []);
  const done = items.filter((x) => got.has(x.key)).length;
  const toggle = (key: string) => void put('mealweeks', { ...week, got: got.has(key) ? [...got].filter((k) => k !== key) : [...got, key] });
  const grams = (v: string, fallback: number) => { const n = Math.round(Number(v)); return n > 0 && n < 2000 ? n : fallback; };

  return (
    <section className="grocery">
      <h2 className="news-head">Grocery list</h2>
      <p className="small muted" style={{ marginTop: 0 }}>
        For your {ids.length} meals, {portions} portions each ({portions / 2} meal{portions === 2 ? '' : 's'} for two of each). Amounts are rounded up to what you'd buy.
      </p>
      <PortionsControl portions={portions} onChange={(n) => savePrefs({ portions: n })} />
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
      <p className="small faint">Salt, pepper, cooking oil and water aren't listed. Check the cupboard before buying spices and pantry items; the amount shown is what the three recipes use.</p>
    </section>
  );
}

/** Five meal ideas a week for a portioned plan; pick three, then shop from the grocery list. */
export function HealthMeals() {
  const weeks = useCollection<MealWeek>('mealweeks');
  const [prefs, savePrefs, ready] = useDoc<MealPrefs>('mealprefs', PREF_DEFAULTS);
  if (!weeks || !ready) return <main className="page"><div className="spinner" /></main>;
  const week = thisWeek();
  const current = weeks.find((w) => w.id === week);
  const ids = (current?.ids ?? []).filter((id) => !!mealFor(id));
  const picked = (current?.picked ?? []).filter((id) => ids.includes(id));
  const locked = !!current?.locked && picked.length === PICKS;
  const liked = new Set(prefs.liked);
  const doc = (patch: Partial<MealWeek>): MealWeek => ({ ...(current ?? {}), id: week, week, ids, picked, ...patch });

  const saveWeek = (next: string[], p: Partial<MealPrefs> = {}, patch: Partial<MealWeek> = {}) => {
    void put('mealweeks', doc({ ids: next, picked: picked.filter((x) => next.includes(x)), ...patch }));
    const shown = [...prefs.shown.filter((s) => s.week !== week), { week, ids: next }].slice(-HISTORY_WEEKS);
    savePrefs({ ...p, shown });
  };
  // New ideas keeps the meals already picked and deals fresh ones around them.
  const deal = () => saveWeek(pick(prefs, N, picked, ids.filter((x) => !picked.includes(x))));
  const swap = (id: string, p: Partial<MealPrefs> = {}) => {
    const others = ids.filter((x) => x !== id);
    const fresh = pick({ ...prefs, ...p }, ids.length, others, [id]).find((x) => !ids.includes(x));
    saveWeek(ids.map((x) => (x === id ? fresh ?? x : x)), p);
  };
  const togglePick = (id: string) => {
    const next = picked.includes(id) ? picked.filter((x) => x !== id) : picked.length < PICKS ? [...picked, id] : picked;
    void put('mealweeks', doc({ picked: next, locked: next.length === PICKS }));
    if (next.length === PICKS) { window.scrollTo({ top: 0, behavior: 'smooth' }); }
  };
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
          Five ideas a week from different cuisines, and no dish repeated within a year. Pick {PICKS} for the week: once you have {PICKS}, they lock in and the grocery list appears.
        </p>
      )}

      {ids.length === 0 ? (
        <div className="meal-empty">
          <button className="btn primary meal-deal" onClick={deal}>Get this week's {N} ideas</button>
        </div>
      ) : locked ? (
        <>
          <div className="row" style={{ justifyContent: 'space-between', margin: '6px 0 10px' }}>
            <span className="label">This week's meals · from {weekLabel}</span>
            <button className="btn sm" onClick={() => void put('mealweeks', doc({ locked: false }))}>Change picks</button>
          </div>
          <div className="stack" style={{ gap: 10 }}>
            {picked.map((id) => <MealCard key={id} meal={mealFor(id)!} liked={liked.has(id)} onLike={() => toggleLike(id)} />)}
          </div>
          <GroceryList week={doc({})} ids={picked} prefs={prefs} savePrefs={savePrefs} />
        </>
      ) : (
        <>
          <div className="row" style={{ justifyContent: 'space-between', margin: '6px 0 10px' }}>
            <span className="label">Week from {weekLabel}</span>
            <button className="btn sm" onClick={deal}>New ideas</button>
          </div>
          <div className={`meal-pickbar ${picked.length ? 'some' : ''}`}>
            Pick {PICKS} for the week
            {picked.length === PICKS
              ? <button className="btn primary sm" onClick={() => void put('mealweeks', doc({ locked: true }))}>Done</button>
              : <strong>{picked.length}/{PICKS}</strong>}
          </div>
          <div className="stack" style={{ gap: 10 }}>
            {ids.map((id) => (
              <MealCard key={id} meal={mealFor(id)!} liked={liked.has(id)} onLike={() => toggleLike(id)} onSwap={() => swap(id)}
                onHide={() => swap(id, { hidden: [...prefs.hidden, id], liked: prefs.liked.filter((x) => x !== id) })}
                picked={picked.includes(id)} onPick={() => togglePick(id)} pickFull={picked.length >= PICKS} />
            ))}
          </div>
        </>
      )}

      <h2 style={{ margin: '24px 0 8px' }}>Favourites</h2>
      {favourites.length === 0 && <p className="muted small">Tap ♡ on an idea you liked to keep it here.</p>}
      <div className="stack" style={{ gap: 10 }}>
        {favourites.map((meal) => <MealCard key={meal.id} meal={meal} liked onLike={() => toggleLike(meal.id)} />)}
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
  const portions = prefs.portions ?? DEFAULT_PORTIONS;
  const r = recipeFor(decodeURIComponent(id), portions);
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
          {[2, 4, 6, 8].map((n) => <button key={n} className={n === portions ? 'on' : ''} aria-pressed={n === portions} onClick={() => savePrefs({ portions: n })}>{n}</button>)}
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
