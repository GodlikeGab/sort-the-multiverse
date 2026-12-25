/**
 * Things, made for these apps. Each is drawn as layers of flat colour on a 48 × 48 stage, from back to front (a colour, a shape,
 * and a third part, 1, for a detail that hardly rises), and then sculpted into a small object with one
 * light from the upper left (shared/clay). The apps show the finished pictures; the drawings stay in
 * each app's `drawn/` folder.
 */
export type Layer = [string, string, 1?];
const n = (v: number) => Math.round(v * 10) / 10;
/** An ellipse, turned by `deg`. */
export const o = (x: number, y: number, rx: number, ry = rx, deg = 0): string => {
  const a = (deg * Math.PI) / 180, dx = n(rx * Math.cos(a)), dy = n(rx * Math.sin(a));
  return `M${n(x - dx)} ${n(y - dy)}A${rx} ${ry} ${deg} 1 1 ${n(x + dx)} ${n(y + dy)}A${rx} ${ry} ${deg} 1 1 ${n(x - dx)} ${n(y - dy)}Z`;
};
/** A box with round corners. */
export const r = (x: number, y: number, w: number, h: number, c = 2): string => `M${n(x + c)} ${y}h${n(w - 2 * c)}a${c} ${c} 0 0 1 ${c} ${c}v${n(h - 2 * c)}a${c} ${c} 0 0 1-${c} ${c}h-${n(w - 2 * c)}a${c} ${c} 0 0 1-${c}-${c}v-${n(h - 2 * c)}a${c} ${c} 0 0 1 ${c}-${c}z`;
/** A stroke of a pen, as a shape: a line with round ends and a width. */
export const pen = (x1: number, y1: number, x2: number, y2: number, w: number, w2 = w): string => {
  const l = Math.hypot(x2 - x1, y2 - y1) || 1, u = (x2 - x1) / l, v = (y2 - y1) / l;
  return `M${n(x1 - v * w)} ${n(y1 + u * w)}A${w} ${w} 0 0 1 ${n(x1 + v * w)} ${n(y1 - u * w)}L${n(x2 + v * w2)} ${n(y2 - u * w2)}A${w2} ${w2} 0 0 1 ${n(x2 - v * w2)} ${n(y2 + u * w2)}Z`;
};

/** A thing in the page, and the same to stand in another drawing, on a 48 × 48 stage: `of` is the address of its picture. */
export const Drawn = ({ of }: { of: string }) => <img className="drawn" src={of} alt="" draggable={false} />;
export const Shape = ({ of }: { of: string }) => <image href={of} width="48" height="48" />;

export interface Ware { key: string; name: string; sub?: string; /** The address of its picture. */ pic: string; on: boolean }
/** Things to buy or do as tiles of pictures, three to a row: a tap takes one, and it stays where it was, so nothing moves under a thumb. */
export function Wares({ items, onTake }: { items: Ware[]; onTake: (key: string) => void }) {
  return (
    <ul className="wares">
      {items.map((x) => (
        <li key={x.key}>
          <button type="button" className={`ware ${x.on ? 'on' : ''}`} aria-pressed={x.on} onClick={() => onTake(x.key)}>
            <span className="ware-pic"><Drawn of={x.pic} /><i className="ware-tick" aria-hidden /></span>
            <strong>{x.name}</strong>{x.sub && <span>{x.sub}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
