import { useEffect, useState } from 'react';
import { put, remove, uid, useCollection } from '../../shared/db';
import { ensureSeeded, localDate, type FoodEntry, type Step } from './data';

interface Day { id: string; done: string[] }

/** The daily routine, one step at a time, and an optional food log. */
export function HealthRoutine() {
  useEffect(() => { void ensureSeeded(); }, []);
  const steps = useCollection<Step>('routine');
  const days = useCollection<Day>('routineDays');
  const food = useCollection<FoodEntry>('food');
  const [editing, setEditing] = useState(false);
  const [newStep, setNewStep] = useState('');
  const [meal, setMeal] = useState('');
  const [date, setDate] = useState(localDate());

  // The day changes at midnight while the app is open.
  useEffect(() => {
    const t = window.setInterval(() => setDate(localDate()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  if (!steps || !days || !food) return <main className="page"><div className="spinner" /></main>;
  const ordered = [...steps].sort((a, b) => a.order - b.order);
  const today = days.find((d) => d.id === date) ?? { id: date, done: [] };
  const next = ordered.find((s) => !today.done.includes(s.id));
  const doneCount = ordered.filter((s) => today.done.includes(s.id)).length;

  const markDone = (s: Step) => void put('routineDays', { ...today, done: [...today.done, s.id] });
  const undo = () => void put('routineDays', { ...today, done: today.done.slice(0, -1) });
  const move = (i: number, dir: -1 | 1) => {
    const a = ordered[i];
    const b = ordered[i + dir];
    if (!a || !b) return;
    void put('routine', { ...a, order: b.order });
    void put('routine', { ...b, order: a.order });
  };

  const meals = food.filter((f) => f.date >= localDate(new Date(Date.now() - 6 * 86400_000))).sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
  const byDay = new Map<string, FoodEntry[]>();
  for (const m of meals) byDay.set(m.date, [...(byDay.get(m.date) ?? []), m]);
  const dayName = (d: string) => (d === date ? 'Today' : new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }));

  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Routine</h1></div>
      {!editing && (
        <div className="routine-card">
          {next ? <>
            <span className="label">Next · {doneCount + 1} of {ordered.length}</span>
            <div className="routine-step">{next.text}</div>
            <button className="btn primary routine-done" onClick={() => markDone(next)}>Done</button>
          </> : ordered.length ? <>
            <span className="label">Today</span>
            <div className="routine-step">Routine done for today.</div>
          </> : <div className="routine-step">No steps yet. Tap Edit routine.</div>}
          <div className="row" style={{ justifyContent: 'center' }}>
            {today.done.length > 0 && <button className="btn ghost sm" onClick={undo}>Undo last</button>}
            <button className="btn ghost sm" onClick={() => setEditing(true)}>Edit routine</button>
          </div>
        </div>
      )}

      {editing && (
        <div className="panel stack">
          <h2>Routine steps</h2>
          {ordered.map((s, i) => (
            <div key={s.id} className="edit-step">
              <input className="input" value={s.text} aria-label={`Step ${i + 1}`} onChange={(e) => void put('routine', { ...s, text: e.target.value })} />
              <button className="btn sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
              <button className="btn sm" onClick={() => move(i, 1)} disabled={i === ordered.length - 1} aria-label="Move down">↓</button>
              <button className="btn ghost sm" onClick={() => void remove('routine', s.id)} aria-label="Delete step">✕</button>
            </div>
          ))}
          <form className="row" onSubmit={(e) => {
            e.preventDefault();
            if (!newStep.trim()) return;
            void put('routine', { id: uid(), text: newStep.trim(), order: (ordered[ordered.length - 1]?.order ?? 0) + 1 });
            setNewStep('');
          }}>
            <input className="input" style={{ flex: 1 }} value={newStep} placeholder="New step" onChange={(e) => setNewStep(e.target.value)} />
            <button className="btn sm" disabled={!newStep.trim()}>Add</button>
          </form>
          <button className="btn primary" style={{ alignSelf: 'flex-start' }} onClick={() => setEditing(false)}>Done editing</button>
        </div>
      )}

      <details className="panel" style={{ marginTop: 16 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 650 }}>Food log <span className="muted small">(optional)</span></summary>
        <form className="row" style={{ marginTop: 12 }} onSubmit={(e) => {
          e.preventDefault();
          if (!meal.trim()) return;
          const now = new Date();
          void put('food', { id: uid(), date: localDate(now), time: now.toTimeString().slice(0, 5), text: meal.trim() });
          setMeal('');
        }}>
          <input className="input" style={{ flex: 1, minWidth: 160 }} value={meal} placeholder="What did you eat?" onChange={(e) => setMeal(e.target.value)} />
          <button className="btn sm" disabled={!meal.trim()}>Add</button>
        </form>
        {[...byDay.entries()].map(([d, list]) => (
          <div key={d} style={{ marginTop: 12 }}>
            <div className="label">{dayName(d)}</div>
            {list.map((m) => (
              <div key={m.id} className="food-row">
                <span className="muted small">{m.time}</span>
                <span>{m.text}</span>
                <button className="btn ghost sm" style={{ marginLeft: 'auto' }} aria-label="Delete" onClick={() => void remove('food', m.id)}>✕</button>
              </div>
            ))}
          </div>
        ))}
      </details>
    </main>
  );
}
