import { useEffect, useRef, useState } from 'react';
import { Modal } from './Modal';
import { shareFile } from './share';

/**
 * Pictures to share (December 2026), drawn on a canvas in the app's own look: black, one light, big
 * numbers on the centre line. Nothing leaves the phone unless you share the picture yourself.
 */
export const INK = { text: '#ffffff', dim: '#93a0a3', soft: '#c9d3d5', cyan: '#00d3ec', line: '#1d2325' };
const FONT = '-apple-system, "SF Pro Display", Inter, system-ui, sans-serif';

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
    const s = document.createElement('canvas'); s.width = 9; s.height = 12;
    s.getContext('2d')!.drawImage(light, 0, 0, 9, 12);
    c.globalAlpha = strength; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(s, -W * 0.15, -h * 0.3, W * 1.3, h * 1.25); c.globalAlpha = 1;
    const fade = c.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, 'rgba(0,0,0,.2)'); fade.addColorStop(1, '#000');
    c.fillStyle = fade; c.fillRect(0, 0, W, h); c.fillStyle = '#000'; c.fillRect(0, h - 1, W, H - h + 1);
  }
  /** Text on the centre line (or at x), shrunk until it fits in `max`. */
  text(t: string, y: number, o: { size: number; weight?: number; color?: string; x?: number; max?: number; spacing?: number; align?: CanvasTextAlign } ) {
    const { c, W } = this;
    const max = o.max ?? W - 120;
    let size = o.size;
    c.textAlign = o.align ?? 'center';
    c.letterSpacing = `${o.spacing ?? 0}px`;
    do { c.font = `${o.weight ?? 760} ${size}px ${FONT}`; if (c.measureText(t).width <= max) break; size *= 0.94; } while (size > 12);
    c.fillStyle = o.color ?? INK.text;
    c.fillText(t, (o.x ?? W / 2) + (o.align ? 0 : (o.spacing ?? 0) / 2), y);
    c.letterSpacing = '0px';
  }
  /** The one big number or word, fading from white into `to`. */
  big(t: string, y: number, size: number, to = INK.cyan) {
    const { c, W } = this;
    let s = size;
    c.textAlign = 'center';
    do { c.font = `900 ${s}px ${FONT}`; c.letterSpacing = `${-s * 0.06}px`; if (c.measureText(t).width <= W - 110) break; s *= 0.95; } while (s > 40);
    const g = c.createLinearGradient(0, y - s * 0.76, 0, y);
    g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#fff'); g.addColorStop(1, to);
    c.fillStyle = g; c.fillText(t, W / 2 - s * 0.03, y); c.letterSpacing = '0px';
  }
  /** A rounded picture, covering its frame. */
  pic(im: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number, r = 24) {
    const { c } = this;
    c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip();
    const k = Math.max(w / im.width, h / im.height);
    c.drawImage(im, x + (w - im.width * k) / 2, y + (h - im.height * k) / 2, im.width * k, im.height * k);
    c.restore();
  }
  /** Up to four facts side by side: the number, its caption under it. */
  facts(list: [string, string][], y: number) {
    const n = list.length;
    list.forEach(([a, b], i) => {
      const x = this.W * ((i + 0.5) / n), max = this.W / n - 36;
      this.text(a, y, { size: 66, weight: 830, x, max });
      this.text(b, y + 52, { size: 32, weight: 600, x, max, color: INK.dim });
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
    void Promise.resolve(draw(new Pen(c, size[0], size[1])))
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
