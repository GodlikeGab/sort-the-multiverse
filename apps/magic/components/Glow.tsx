import { useEffect, useRef } from 'react';

/**
 * A card's light: its picture drawn down to a handful of points and up again, until only its colours
 * are left. It is drawn once, into a small canvas that the screen enlarges. A blur of the picture itself
 * looks the same but Safari works it out again whenever something near it moves (December 2026: it
 * was part of what made a swipe stutter on the iPhone).
 */
const W = 288, H = 384, w = 40, h = 54;
/** What a deck's colours light up as (the stones of the table are cut from the same). */
const HUE: Record<string, string> = { W: '#e9d594', U: '#2f7dff', B: '#8450f2', R: '#f2461f', G: '#1fae4f' };
const clouds = new Map<string, Promise<HTMLCanvasElement | null>>();

function canvas(width: number, height: number) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const x = c.getContext('2d');
  if (x) x.imageSmoothingQuality = 'high';
  return [c, x] as const;
}

/** Only the colours of a picture, small and soft. Kept for the last few, so a card can have it ready before its turn. */
export function cloudOf(src: string, colors = ''): Promise<HTMLCanvasElement | null> {
  const key = src + colors, had = clouds.get(key);
  if (had) return had;
  const made = (async () => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const [tiny, a] = canvas(10, 14), [soft, b] = canvas(w, h), [out, c] = canvas(w, h);
    if (!a || !b || !c) return null;
    // Of a whole card only its picture: the gray of its text would lie over everything.
    const card = img.height > img.width, iw = img.width, ih = img.height;
    if (card) a.drawImage(img, iw * 0.08, ih * 0.12, iw * 0.84, ih * 0.42, 0, 0, 10, 14); else a.drawImage(img, 0, 0, 10, 14);
    b.drawImage(tiny, 0, 0, w, h);
    // The same picture many times over, each a little to the side: what is left has no edge anywhere.
    let n = 0;
    for (let y = -6; y <= 6; y += 3) for (let x = -6; x <= 6; x += 3) { c.globalAlpha = 1 / ++n; c.drawImage(soft, x - 7, y - 7, w + 14, h + 14); }
    // Richer, and darker: a light, not a picture. Laid over itself, a colour gets stronger and a gray stays gray; the
    // `saturation` of a canvas gave every gray a colour of its own, in patches with hard edges.
    const [self, d] = canvas(w, h);
    if (!d) return null;
    for (const much of [0.8, 0.5]) { d.globalCompositeOperation = 'copy'; d.drawImage(out, 0, 0); c.globalCompositeOperation = 'overlay'; c.globalAlpha = much; c.drawImage(self, 0, 0); }
    // Nothing pale: a white flower would stand on the page as a gray cloud.
    c.globalCompositeOperation = 'darken'; c.globalAlpha = 1; c.fillStyle = '#787878'; c.fillRect(0, 0, w, h);
    // The colours of the deck, as its stones have them, lean over it from one side to the other.
    const own = [...colors].flatMap((x) => HUE[x] ?? []);
    if (own.length) {
      const g = c.createLinearGradient(0, h * 0.35, w, h * 0.65);
      own.forEach((x, i) => g.addColorStop(own.length === 1 ? 0 : 0.12 + (0.76 * i) / (own.length - 1), x));
      c.globalCompositeOperation = 'color'; c.globalAlpha = 0.5; c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.5; c.fillRect(0, 0, w, h);
    }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.36; c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    return out;
  })().catch(() => null);
  clouds.set(key, made);
  void made.then((c) => { if (!c) clouds.delete(key); }); // it may come through next time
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
export function Glow({ src, colors = '', round = false, className = '' }: { src?: string | null; /** The colours of the deck it stands for. */ colors?: string; round?: boolean; className?: string }) {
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
    if (src) void cloudOf(src, colors).then(show); else show(null);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [src, round]);
  return <span ref={box} className={`glow ${className}`} aria-hidden><canvas width={W} height={H} /><canvas width={W} height={H} /></span>;
}
