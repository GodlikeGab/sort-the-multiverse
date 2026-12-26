import { useEffect, useRef } from 'react';

/**
 * A card's light: its picture drawn down to a handful of points and up again, until only its colours
 * are left. It is drawn once, into a small canvas that the screen enlarges. A blur of the picture itself
 * looks the same but Safari works it out again whenever something near it moves (December 2026: it
 * was part of what made a swipe stutter on the iPhone).
 */
const W = 288, H = 384, w = 40, h = 54;
const clouds = new Map<string, Promise<HTMLCanvasElement | null>>();

function canvas(width: number, height: number) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const x = c.getContext('2d');
  if (x) x.imageSmoothingQuality = 'high';
  return [c, x] as const;
}

/** Only the colours of a picture, small and soft. Kept for the last few, so a card can have it ready before its turn. */
export function cloudOf(src: string): Promise<HTMLCanvasElement | null> {
  const had = clouds.get(src);
  if (had) return had;
  const made = (async () => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const [tiny, a] = canvas(10, 14), [soft, b] = canvas(w, h), [out, c] = canvas(w, h);
    if (!a || !b || !c) return null;
    a.drawImage(img, 0, 0, 10, 14);
    b.drawImage(tiny, 0, 0, w, h);
    // The same picture many times over, each a little to the side: what is left has no edge anywhere.
    let n = 0;
    for (let y = -6; y <= 6; y += 3) for (let x = -6; x <= 6; x += 3) { c.globalAlpha = 1 / ++n; c.drawImage(soft, x - 7, y - 7, w + 14, h + 14); }
    // Richer, and darker: a light, not a picture.
    c.globalCompositeOperation = 'saturation'; c.globalAlpha = 0.4; c.fillStyle = '#f00'; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.38; c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    return out;
  })().catch(() => null);
  clouds.set(src, made);
  void made.then((c) => { if (!c) clouds.delete(src); }); // it may come through next time
  if (clouds.size > 12) clouds.delete(clouds.keys().next().value!);
  return made;
}

/** Lets a drawing die away towards its rim, or towards its foot. */
function fade(x: CanvasRenderingContext2D, round: boolean) {
  x.globalCompositeOperation = 'destination-in';
  const g = round ? x.createRadialGradient(0, 0, 0, 0, 0, 1) : x.createLinearGradient(0, 0, 0, H);
  // Eased, so that no ring or line shows where it begins or ends.
  for (let i = 0; i <= 10; i++) { const t = i / 10; g.addColorStop(round ? 0.24 + t * 0.76 : 0.3 + t * 0.7, `rgb(0 0 0 / ${((Math.cos(t * Math.PI) + 1) / 2).toFixed(3)})`); }
  x.fillStyle = g;
  if (round) { x.translate(W / 2, H / 2); x.scale(W / 2, H / 2); x.fillRect(-1, -1, 2, 2); } else x.fillRect(0, 0, W, H);
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalCompositeOperation = 'source-over';
}

const CHANGE = 620; // as long as one light takes to give way to the next (look.css)

/** The light itself. Another card's comes in over the last one; `round` dies away on every side, else only downwards. */
export function Glow({ src, round = false, className = '' }: { src?: string | null; round?: boolean; className?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const s = useRef({ on: 1, free: 0, shows: undefined as string | null | undefined });
  useEffect(() => {
    const q = s.current;
    let alive = true, timer = 0;
    const show = (c: HTMLCanvasElement | null) => {
      const two = box.current?.querySelectorAll('canvas');
      if (!alive || !two || q.shows === src) return;
      const now = performance.now();
      if (now < q.free) { timer = window.setTimeout(() => show(c), q.free - now); return; } // the other one is still going out
      const next = two[1 - q.on], x = next.getContext('2d');
      if (!x) return;
      q.free = now + (q.shows === undefined ? 0 : CHANGE);
      q.shows = src; q.on = 1 - q.on;
      x.clearRect(0, 0, W, H);
      if (c) { x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, W, H); fade(x, round); }
      next.classList.add('on');
      two[1 - q.on].classList.remove('on');
    };
    if (src) void cloudOf(src).then(show); else show(null);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [src, round]);
  return <span ref={box} className={`glow ${className}`} aria-hidden><canvas width={W} height={H} /><canvas width={W} height={H} /></span>;
}
