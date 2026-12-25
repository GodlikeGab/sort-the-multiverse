import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Story, type Page } from '../../../shared/Story';
import { api, projectCardImage, type Card, type Project, type RoundInfo } from '../api';
import { Turnable } from '../../../shared/Solid';
import { Stack } from './Deck';
import { TypeRings } from './Shared';

interface Told { cards: Card[]; types: { type: string; count: number }[]; rounds: RoundInfo[] }
const nice = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

/** A finished round told one screen at a time (December 2026): counts and your own cards only. */
export function RoundStoryCard({ project }: { project: Project }) {
  const [told, setTold] = useState<Told | null>(null);
  const [busy, setBusy] = useState(false);
  const s = project.state!;
  const open = () => {
    setBusy(true);
    Promise.all([api.deckCards(project.id), api.deckStats(project.id), api.rounds(project.id)])
      .then(([d, st, rounds]) => setTold({ cards: d.cards.filter((c) => c.id !== d.commanderId), types: st.byType, rounds }))
      .catch(() => {}).finally(() => setBusy(false));
  };
  return (
    <>
      <button type="button" className="story-card-btn" disabled={busy} onClick={open}>
        <span className="sc-ring"><span className="ink" data-ico="play" aria-hidden /></span>
        <span><strong>The story of round {s.round}</strong><span className="small muted">{s.total.toLocaleString()} cards down to {s.keep.toLocaleString()}</span></span>
        <i className="go" aria-hidden />
      </button>
      {told && <RoundStory project={project} told={told} onClose={() => setTold(null)} />}
    </>
  );
}

/** Cards falling away into the dark: their backs only, always the same ones in the same places. */
const Falling = () => <span className="rs-fall">{Array.from({ length: 16 }, (_, i) => <b key={i} className="card-back" style={{ left: `${(i * 61 + 3) % 92}%`, '--r': `${((i * 53) % 70) - 35}deg`, '--s': (0.6 + ((i * 29) % 50) / 100).toFixed(2), animationDelay: `${-((i * 1.37) % 6).toFixed(2)}s`, animationDuration: `${5 + ((i * 0.73) % 3)}s`, '--y': `${(i * 23) % 100}%` } as CSSProperties} />)}</span>;

function RoundStory({ project, told, onClose }: { project: Project; told: Told; onClose: () => void }) {
  const s = project.state!;
  const art = projectCardImage(project);
  const best = [...s.days].sort((a, b) => b.n - a.n)[0];
  const first = told.rounds[0];
  const pool = first?.pool ?? s.total;
  // A different handful of the kept cards each time, evenly at random.
  const [wall] = useState(() => [...told.cards].sort(() => Math.random() - 0.5).slice(0, 12));
  const pages: Page[] = [
    { key: 'open', art, ms: 4400, body: <><Turnable enter={-70} label="the deck" className="rs-deck"><Stack art={art} n={s.keep} /></Turnable><h2>{project.name}</h2><p>Round {s.round} is done</p></> },
    { key: 'pool', ms: 4400, body: <><span className="rs-deck side" aria-hidden><Stack art={art} n={s.total} most={300} /></span><h2>You looked at</h2><strong className="story-big">{s.total.toLocaleString()}</strong><h2>cards, one by one</h2></> },
    { key: 'cut', glow: '#ff5468', ms: 4400, back: <Falling />, body: <><h2>You cut</h2><strong className="story-big">{s.cut.toLocaleString()}</strong><p>{Math.round((s.cut / Math.max(1, s.total)) * 100)}% of the round</p></> },
    { key: 'keep', glow: '#46f08d', ms: 7000, body: <><strong className="story-big">{s.keep.toLocaleString()}</strong><h2>stayed</h2><div className="rs-wall">{wall.map((c, i) => c.images.normal && <img key={c.id} src={c.images.normal} alt={c.name} style={{ animationDelay: `${i * 70}ms` }} />)}</div></> },
  ];
  if (told.types.length > 1) pages.push({ key: 'types', ms: 7000, body: <><h2>What stayed</h2><TypeRings types={told.types} of={s.keep} /></> });
  if (best?.n) pages.push({ key: 'day', glow: '#ffcf4a', body: <><h2>Your biggest day lately</h2><strong className="story-big">{best.n.toLocaleString()}</strong><p>decisions on {nice(best.date)}</p></> });
  if (told.rounds.length > 1) pages.push({ key: 'rounds', ms: 7000, body: <><h2>From {pool.toLocaleString()} to {s.keep.toLocaleString()}</h2><div className="story-list">{told.rounds.map((r) => <div key={r.number}><span>Round {r.number}</span><strong>{r.pool.toLocaleString()} to {r.keep.toLocaleString()}</strong></div>)}</div></> });
  pages.push({ key: 'end', art, body: <><h2>What’s next?</h2><Link className="btn primary" to={`/magic/projects/${project.id}/swipe`}>Round {s.round + 1}</Link>{s.keep > 0 && <Link className="btn" to={`/magic/projects/${project.id}/printings`}>Choose the printings</Link>}<button type="button" className="btn" onClick={onClose}>Done</button></> });
  return <Story label={`Round ${s.round}`} pages={pages} onClose={onClose} />;
}
