import { useMemo, useRef, useState, type CSSProperties } from 'react';
import * as db from '../../../shared/db';
import { Modal, useSheetClose } from '../../../shared/Modal';
import { INK, Poster, type Pen } from '../../../shared/Poster';
import { say } from '../../../shared/say';
import { GAMES, HUES, OUT_SAYS, type Played } from './game';

/** A finished game read back (December 2026): who won, everyone's life through the game, and a picture of it to share. */
export const gameDay = (d: string, long = false) =>
  new Date(`${d}T12:00:00`).toLocaleDateString(undefined, long ? { weekday: 'long', month: 'long', day: 'numeric' } : { weekday: 'short', month: 'short', day: 'numeric' });
export const gameTime = (m: number | null) => (m == null ? '' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`);
export const wonBy = (g: Played) => (g.winner == null ? (g.won == null ? 'No winner' : 'You lost') : g.winner === 0 ? 'You won' : `${g.players[g.winner]?.name ?? 'Another player'} won`);

/** Where the numbers sit: time across, life up, with a line at zero. */
function frame(line: number[][], W: number, H: number, pad: { l: number; r: number; t: number; b: number }) {
  const end = Math.max(1, line[line.length - 1][0]);
  const all = line.flatMap((r) => r.slice(1));
  const top = Math.max(10, Math.ceil(Math.max(...all) / 10) * 10), low = Math.min(0, Math.floor(Math.min(...all) / 10) * 10);
  const x = (t: number) => pad.l + (t / end) * (W - pad.l - pad.r);
  const y = (n: number) => pad.t + ((top - n) / (top - low)) * (H - pad.t - pad.b);
  const step = top - low > 60 ? 20 : 10;
  const grid = Array.from({ length: Math.floor((top - low) / step) + 1 }, (_, i) => low + i * step);
  /** Life holds until something changes it, so the line goes across, then up or down. */
  const path = (s: number) => line.map((r, i) => (i ? `H${x(r[0]).toFixed(1)}V${y(r[s + 1]).toFixed(1)}` : `M${x(r[0]).toFixed(1)},${y(r[s + 1]).toFixed(1)}`)).join('');
  return { x, y, grid, path, end };
}

/** Everyone's life through the game. Under a finger, the list below reads the lives at that moment. */
function LifeLines({ g, at, setAt }: { g: Played; at: number | null; setAt: (i: number | null) => void }) {
  const box = useRef<SVGSVGElement>(null);
  const W = 360, H = 200;
  const f = useMemo(() => frame(g.line, W, H, { l: 30, r: 12, t: 10, b: 24 }), [g.line]);
  const last = g.line.length - 1;
  const pick = (cx: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const x = ((cx - r.left) / r.width) * W;
    let i = 0;
    while (i < last && f.x(g.line[i + 1][0]) <= x) i++;
    setAt(i);
  };
  return (
    <svg ref={box} className="life-lines" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Life totals through the game"
      onPointerDown={(e) => pick(e.clientX)} onPointerMove={(e) => pick(e.clientX)} onPointerLeave={() => setAt(null)}>
      {f.grid.map((n) => <g key={n}><line x1={30} x2={W - 12} y1={f.y(n)} y2={f.y(n)} className={`chart-grid ${n === 0 ? 'zero' : ''}`} /><text x={23} y={f.y(n) + 4} textAnchor="end" className="chart-axis">{n}</text></g>)}
      <text x={30} y={H - 6} className="chart-axis">start</text>
      <text x={W - 12} y={H - 6} textAnchor="end" className="chart-axis">{gameTime(g.minutes)}</text>
      {g.players.map((p, i) => <path key={i} d={f.path(i)} stroke={HUES[p.hue]} />)}
      {at != null && <line x1={f.x(g.line[at][0])} x2={f.x(g.line[at][0])} y1={10} y2={H - 24} className="chart-cross" />}
      {g.players.map((p, i) => <circle key={i} cx={f.x(g.line[at ?? last][0])} cy={f.y(g.line[at ?? last][i + 1])} r={4.5} fill={HUES[p.hue]} stroke="#000" strokeWidth={2} />)}
    </svg>
  );
}

function GamePoster({ g, onClose }: { g: Played; onClose: () => void }) {
  const draw = (p: Pen) => {
    const hue = g.winner == null ? '#00b9d6' : HUES[g.players[g.winner].hue];
    p.back(hue, 0.5);
    p.text(gameDay(g.date, true).toUpperCase(), 128, { size: 34, weight: 700, color: INK.soft, spacing: 5 });
    p.text('Commander night', 214, { size: 70, weight: 860 });
    p.big(g.winner == null ? 'No winner' : g.players[g.winner].name, 450, 210, hue);
    if (g.winner != null) p.text('TAKES THE GAME', 520, { size: 34, weight: 700, color: INK.dim, spacing: 9 });
    let y = 600;
    if (g.line.length > 1) {
      const { c } = p;
      const f = frame(g.line, 920, 460, { l: 60, r: 14, t: 8, b: 8 });
      c.save(); c.translate(70, y);
      for (const n of f.grid) { c.fillStyle = n === 0 ? '#39464a' : INK.line; c.fillRect(60, f.y(n) - 1, 846, 2); c.fillStyle = INK.dim; c.font = '600 26px -apple-system, Inter, system-ui, sans-serif'; c.textAlign = 'right'; c.fillText(String(n), 44, f.y(n) + 9); }
      g.players.forEach((s, i) => {
        c.strokeStyle = HUES[s.hue]; c.lineWidth = 7; c.lineJoin = 'round'; c.stroke(new Path2D(f.path(i)));
        c.fillStyle = HUES[s.hue]; c.beginPath(); c.arc(f.x(f.end), f.y(g.line[g.line.length - 1][i + 1]), 11, 0, 7); c.fill();
      });
      c.restore();
      y += 540;
    }
    const row = Math.min(76, (1470 - y) / g.players.length);
    g.players.forEach((s, i) => {
      const at = y + 40 + i * row;
      p.c.fillStyle = HUES[s.hue]; p.c.beginPath(); p.c.arc(110, at - 13, 14, 0, 7); p.c.fill();
      p.text(s.name, at, { size: 42, weight: i === g.winner ? 850 : 640, x: 150, max: 480, align: 'left', color: i === g.winner ? INK.text : INK.soft });
      p.text(s.out ? OUT_SAYS[s.out] : s.life == null ? '' : `${s.life} life`, at, { size: 38, weight: 700, x: p.W - 96, max: 340, align: 'right', color: i === g.winner ? INK.text : INK.dim });
    });
    p.text([g.deck?.name, gameTime(g.minutes)].filter(Boolean).join(' · '), 1552, { size: 34, weight: 600, color: INK.dim });
  };
  return <Poster title="Your game" file={`commander-${g.date}`} label={`${wonBy(g)}, ${gameDay(g.date, true)}`} draw={draw} onClose={onClose} />;
}

function Body({ g, onPoster }: { g: Played; onPoster: () => void }) {
  const [at, setAt] = useState<number | null>(null);
  const close = useSheetClose();
  const order = g.players.map((_, i) => i).sort((a, b) => Number(b === g.winner) - Number(a === g.winner) || (g.players[b].life ?? 0) - (g.players[a].life ?? 0));
  const remove = () => {
    close();
    void db.remove(GAMES, g.id).then(() => say('Game deleted', () => db.put(GAMES, g)));
  };
  return (
    <div className="played" style={{ '--c': g.winner == null ? 'var(--glow)' : HUES[g.players[g.winner]?.hue ?? 0] } as CSSProperties}>
      <header>
        <span className="label">{gameDay(g.date, true)}</span>
        <h2>{wonBy(g)}</h2>
        <span className="muted small">{[g.deck?.name, gameTime(g.minutes)].filter(Boolean).join(' · ')}</span>
      </header>
      {g.line.length > 1 && <LifeLines g={g} at={at} setAt={setAt} />}
      {g.players.length > 0 && <ul className="played-list">
        {order.map((i) => {
          const p = g.players[i];
          return (
            <li key={i} className={i === g.winner ? 'won' : ''} style={{ '--c': HUES[p.hue] } as CSSProperties}>
              <i aria-hidden /><strong>{p.name}</strong>
              <span>{at != null ? `${g.line[at][i + 1]} life` : i === g.winner ? (p.life != null ? `Won at ${p.life}` : 'Won') : p.out ? OUT_SAYS[p.out] : p.life != null ? `${p.life} life` : ''}</span>
            </li>
          );
        })}
      </ul>}
      <div className="row pair">
        <button type="button" className="btn" onClick={remove}>Delete</button>
        {g.players.length > 0 && <button type="button" className="btn primary" onClick={onPoster}>Make a poster</button>}
      </div>
    </div>
  );
}

export function PlayedSheet({ g, onClose }: { g: Played; onClose: () => void }) {
  const [poster, setPoster] = useState(false);
  return (
    <>
      <Modal onClose={onClose}><Body g={g} onPoster={() => setPoster(true)} /></Modal>
      {poster && <GamePoster g={g} onClose={() => setPoster(false)} />}
    </>
  );
}
