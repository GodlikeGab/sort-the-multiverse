import { Link, useParams } from 'react-router-dom';
import { put, useCollection, useDoc } from '../hub/db';
import { DEFAULT_PORTIONS, dishKey, HISTORY_WEEKS, mealFor, pick, PREF_DEFAULTS, thisWeek, type Meal, type MealPrefs, type MealWeek } from './mealdata';
import { MIX_STATS } from './mealmix';
import { recipeFor } from './mealrecipe';

const N = 5;

function MealCard({ meal, liked, onLike, onSwap, onHide }: { meal: Meal; liked: boolean; onLike: () => void; onSwap?: () => void; onHide?: () => void }) {
  return (
    <div className="panel meal-card">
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
        {onSwap && <button className="btn sm" onClick={onSwap}>Swap</button>}
        {onHide && <button className="btn ghost sm" onClick={onHide}>Not for us</button>}
        <Link className="btn ghost sm" to={`/health/recipe/${encodeURIComponent(meal.id)}`}>Recipe</Link>
      </div>
    </div>
  );
}

/** Five meal ideas a week for a portioned plan: weigh the protein and the carbs, add vegetables. */
export function HealthMeals() {
  const weeks = useCollection<MealWeek>('mealweeks');
  const [prefs, savePrefs, ready] = useDoc<MealPrefs>('mealprefs', PREF_DEFAULTS);
  if (!weeks || !ready) return <main className="page"><div className="spinner" /></main>;
  const week = thisWeek();
  const current = weeks.find((w) => w.id === week);
  const ids = (current?.ids ?? []).filter((id) => !!mealFor(id));
  const liked = new Set(prefs.liked);

  const saveWeek = (next: string[], p: Partial<MealPrefs> = {}) => {
    void put('mealweeks', { id: week, week, ids: next });
    const shown = [...prefs.shown.filter((s) => s.week !== week), { week, ids: next }].slice(-HISTORY_WEEKS);
    savePrefs({ ...p, shown });
  };
  const deal = () => saveWeek(pick(prefs, N, [], ids));
  const swap = (id: string, p: Partial<MealPrefs> = {}) => {
    const others = ids.filter((x) => x !== id);
    const fresh = pick({ ...prefs, ...p }, ids.length, others, [id]).find((x) => !ids.includes(x));
    saveWeek(ids.map((x) => (x === id ? fresh ?? x : x)), p);
  };
  const toggleLike = (id: string) => savePrefs({ liked: liked.has(id) ? prefs.liked.filter((x) => x !== id) : [...prefs.liked, id] });
  const favourites = prefs.liked.map((id) => mealFor(id)).filter((x): x is Meal => !!x);
  const hiddenCount = new Set(prefs.hidden.map(dishKey)).size;

  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Meal ideas</h1></div>
      <p className="small muted" style={{ marginTop: 0 }}>
        Every idea is put together fresh: a protein and a carb to weigh to your plan's amounts, a sauce, a fat source and vegetables, all from one cuisine.
        Five a week from different cuisines, with different proteins, and no dish repeated within a year. Not feeling one? Swap it.
      </p>

      {ids.length === 0 ? (
        <div className="meal-empty">
          <button className="btn primary meal-deal" onClick={deal}>Get this week's {N} ideas</button>
        </div>
      ) : (
        <>
          <div className="row" style={{ justifyContent: 'space-between', margin: '6px 0 10px' }}>
            <span className="label">Week of {new Date(`${week}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
            <button className="btn sm" onClick={deal}>New ideas</button>
          </div>
          <div className="stack" style={{ gap: 10 }}>
            {ids.map((id) => {
              const meal = mealFor(id)!;
              return (
                <MealCard key={id} meal={meal} liked={liked.has(id)} onLike={() => toggleLike(id)} onSwap={() => swap(id)}
                  onHide={() => swap(id, { hidden: [...prefs.hidden, id], liked: prefs.liked.filter((x) => x !== id) })} />
              );
            })}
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
