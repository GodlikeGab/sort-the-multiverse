import { useEffect, useRef, useState } from 'react';
import { Modal } from './Modal';
import { shareFile } from './share';
import mona from './fonts/mona-sans.woff2?url';
import monaExt from './fonts/mona-sans-ext.woff2?url';

/**
 * Pictures to share (December 2026), drawn on a canvas in the app's own look: black, one light, one
 * large number, the app's own letters. Nothing leaves the phone unless you share the picture yourself.
 */
export const INK = { text: '#f2f6f7', dim: '#8d999d', soft: '#c3cdd0', cyan: '#22e3ff', line: 'rgba(214,240,247,.14)' };
/** The letters: `t` for names (the app's cut), `n` for large numbers, `b` for everything else. */
export type Cut = 't' | 'n' | 'b';
/** A canvas in Safari takes no width for its letters, so each width the pictures use is a face of its own. */
const faces = new Map<number, Promise<unknown>>();
const wide = (w: number) => {
  const face = (url: string) => { const f = new FontFace(`Mona ${w}`, `url("${url}")`, { weight: '200 900', stretch: `${w}%`, ...(url === monaExt && { unicodeRange: 'U+0100-1FFF' }) }); document.fonts.add(f); return f.load().catch(() => null); };
  if (!faces.has(w)) faces.set(w, Promise.all([mona, monaExt].map(face)));
  return faces.get(w)!;
};
function letters(cut: Cut) {
  const css = getComputedStyle(document.documentElement);
  const v = (n: string) => css.getPropertyValue(n).trim();
  const [f, w, s, t] = cut === 'b' ? ['', '', '', ''] : cut === 'n' ? ['--nf', '--nw', '--ns', '--nt'] : ['--df', '--dw', '--ds', '--dt'];
  const family = (f && v(f)) || 'Mona, -apple-system, system-ui, sans-serif';
  const width = (/^mona/i.test(family) && s && parseFloat(v(s))) || 100;
  return { family: width === 100 ? family : `"Mona ${width}", ${family}`, width, weight: Number(w && v(w)) || 0, track: (t && parseFloat(v(t))) || 0 };
}
/** The letters first: a canvas draws in another face, without a word, while they are still loading. */
const inked = () => Promise.all((['t', 'n', 'b'] as Cut[]).map(letters).map((l) => (l.width === 100 ? document.fonts.load(`${l.weight || 480} 40px ${l.family}`) : wide(l.width)))).catch(() => null);

/** A picture for the canvas, or null when its site does not let the app copy it. */
export const loadPic = (src: string | null | undefined) => new Promise<HTMLImageElement | null>((ok) => {
  if (!src) return ok(null);
  const im = new Image();
  im.crossOrigin = 'anonymous';
  const t = window.setTimeout(() => ok(null), 8000);
  im.onload = () => { clearTimeout(t); ok(im); };
  im.onerror = () => { clearTimeout(t); ok(null); };
  // A separate address, so a copy cached without permission to reuse it is not served again.
  im.src = src.startsWith('data:') || src.startsWith('blob:') || !/^https?:/.test(src) ? src : `${src}${src.includes('?') ? '&' : '?'}card=1`;
});

/** Only the colours of a picture: down to 9 × 12 dots and up again, by halves, so every browser blurs it alike. */
function colours(im: CanvasImageSource) {
  let at = im;
  for (const k of [32, 16, 8, 4, 2, 1, 2, 4, 8, 16, 32]) {
    const s = document.createElement('canvas');
    s.width = 9 * k; s.height = 12 * k;
    s.getContext('2d')!.drawImage(at, 0, 0, s.width, s.height);
    at = s;
  }
  return at;
}

/** What a poster is drawn with. */
export class Pen {
  constructor(public c: CanvasRenderingContext2D, public W: number, public H: number) {}
  /** Black, with a light at the top: a colour, or a picture blurred until only its colours are left. */
  back(light: string | HTMLImageElement | null, strength = 0.6) {
    const { c, W, H } = this;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    if (!light) return;
    const h = Math.min(H, W * 0.95);
    if (typeof light === 'string') {
      const g = c.createRadialGradient(W / 2, 0, 0, W / 2, 0, h);
      g.addColorStop(0, light); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = strength; c.fillStyle = g; c.fillRect(0, 0, W, h); c.globalAlpha = 1;
      return;
    }
    c.imageSmoothingQuality = 'high';
    c.globalAlpha = strength; c.drawImage(colours(light), -W * 0.15, -h * 0.3, W * 1.3, h * 1.25); c.globalAlpha = 1;
    const fade = c.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, 'rgba(0,0,0,.2)'); fade.addColorStop(1, '#000');
    c.fillStyle = fade; c.fillRect(0, 0, W, h); c.fillStyle = '#000'; c.fillRect(0, h - 1, W, H - h + 1);
  }
  /** Letters set this close together swallow the spaces between words: each gets a hair more. */
  private spaced(t: string, cut: Cut) { return letters(cut).track <= -0.04 ? t.replace(/ /g, ' \u200a') : t; }
  private font(size: number, cut: Cut, weight?: number) {
    const l = letters(cut);
    this.c.font = `${weight ?? (l.weight || 480)} ${size}px ${l.family}`;
    this.c.letterSpacing = `${(l.track || -0.008) * size}px`;
  }
  /** Text on the centre line (or at x), shrunk until it fits in `max`. */
  text(words: string, y: number, o: { size: number; cut?: Cut; weight?: number; color?: string; x?: number; max?: number; align?: CanvasTextAlign }) {
    const { c, W } = this;
    const t = this.spaced(words, o.cut ?? 'b');
    const max = o.max ?? W - 120;
    let size = o.size;
    c.textAlign = o.align ?? 'center';
    do { this.font(size, o.cut ?? 'b', o.weight); if (c.measureText(t).width <= max) break; size *= 0.94; } while (size > 12);
    c.fillStyle = o.color ?? INK.text;
    c.fillText(t, o.x ?? W / 2, y);
    c.letterSpacing = '0px';
  }
  /** The one large number or word: white, with a breath of the light at its foot. */
  big(words: string, y: number, size: number, light = INK.cyan, cut: Cut = 'n') {
    const { c, W } = this;
    const t = this.spaced(words, cut);
    let s = size;
    c.textAlign = 'center';
    do { this.font(s, cut); if (c.measureText(t).width <= W - 130) break; s *= 0.95; } while (s > 40);
    const track = parseFloat(c.letterSpacing) || 0;
    c.fillStyle = '#fff'; c.fillText(t, W / 2 + track / 2, y);
    const g = c.createLinearGradient(0, y - s * 0.42, 0, y);
    g.addColorStop(0, `${light}00`); g.addColorStop(1, `${light}73`);
    c.fillStyle = g; c.fillText(t, W / 2 + track / 2, y); c.letterSpacing = '0px';
  }
  /** A hairline on the centre line. */
  rule(y: number, w = this.W - 192) { this.c.fillStyle = INK.line; this.c.fillRect((this.W - w) / 2, y, w, 2); }
  /** A rounded picture, covering its frame. */
  pic(im: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number, r = 24) {
    const { c } = this;
    c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip();
    const k = Math.max(w / im.width, h / im.height);
    c.drawImage(im, x + (w - im.width * k) / 2, y + (h - im.height * k) / 2, im.width * k, im.height * k);
    c.restore();
  }
  /** Up to four facts side by side, parted by hairlines: the number, its caption under it. */
  facts(list: [string, string][], y: number) {
    const n = list.length, w = Math.min(this.W - 120, n * 330), x0 = (this.W - w) / 2;
    list.forEach(([a, b], i) => {
      const x = x0 + w * ((i + 0.5) / n), max = w / n - 40;
      this.text(a, y, { size: 68, cut: 'n', x, max });
      this.text(b, y + 50, { size: 31, x, max, color: INK.dim });
      if (i) { this.c.fillStyle = INK.line; this.c.fillRect(x0 + (w * i) / n, y - 50, 2, 104); }
    });
  }
}

export function Poster({ title, file, label, size = [1080, 1620], draw, onClose }: {
  title: string; file: string; label: string; size?: [number, number]; draw: (p: Pen) => Promise<void> | void; onClose: () => void;
}) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    const el = cv.current;
    const c = el?.getContext('2d');
    if (!el || !c) return;
    void inked()
      .then(() => draw(new Pen(c, size[0], size[1])))
      .then(() => el.toBlob((b) => { if (alive) { if (b) setBlob(b); else setFailed(true); } }, 'image/png'))
      .catch(() => alive && setFailed(true));
    return () => { alive = false; };
    // Drawn once, from things as they were when the sheet opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Modal onClose={onClose} narrow>
      <div className="poster-sheet">
        <h2>{title}</h2>
        <canvas ref={cv} width={size[0]} height={size[1]} role="img" aria-label={label} />
        {failed ? <p className="small muted">The picture could not be made.</p>
          : <button type="button" className="btn primary wide-btn" disabled={!blob} onClick={() => blob && void shareFile(new File([blob], `${file}.png`, { type: 'image/png' }))}>{blob ? 'Share picture' : 'Drawing…'}</button>}
      </div>
    </Modal>
  );
}
