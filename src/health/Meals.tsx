import { put, useCollection, useDoc } from '../hub/db';
import { dishKey, mealFor, MEALS, pick, PREF_DEFAULTS, thisWeek, type Meal, type MealPrefs, type MealWeek } from './mealdata';
import { GENERATED_COUNT } from './mealgen';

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
        <dt>Veggies</dt><dd>{meal.veg}</dd>
        <dt>Flavour</dt><dd>{meal.extra}</dd>
      </dl>
      <div className="row">
        {onSwap && <button className="btn sm" onClick={onSwap}>Swap</button>}
        {onHide && <button className="btn ghost sm" onClick={onHide}>Not for us</button>}
        <a className="btn ghost sm" href={`https://www.google.com/search?q=${encodeURIComponent(`${meal.name} healthy recipe`)}`} target="_blank" rel="noreferrer">Recipe ↗</a>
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
    const shown = [...prefs.shown.filter((s) => s.week !== week), { week, ids: next }].slice(-8);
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
        Each idea has one protein and one carb to weigh to your plan's amounts, with vegetables as the plan allows and a light sauce.
        Five new ideas each week from different cuisines, with different proteins, and no dish from the last eight weeks.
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
        About {(MEALS.length + GENERATED_COUNT).toLocaleString()} different dishes ({MEALS.length} written ideas, the rest combined from 14 cuisines), each with its own mix of vegetables{hiddenCount ? ` · ${hiddenCount} marked not for us` : ''}.
        {hiddenCount > 0 && <> <button className="btn ghost sm" onClick={() => { if (confirm('Bring back every idea marked "Not for us"?')) savePrefs({ hidden: [] }); }}>Bring them back</button></>}
      </p>
    </main>
  );
}
