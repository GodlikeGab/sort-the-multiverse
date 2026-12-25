/**
 * Things, drawn for these apps: small pictures in solid colour on a 48 × 48 stage, lit from the upper
 * left by one shared sheen, their parts held apart by a thin dark gap. A picture is a list of layers
 * from back to front: a colour, a shape, and a third part (1) for a detail that needs no gap around
 * it. Health's food and what Games' setup needs are drawn with it.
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

// The sheen is put on the page once, so a picture only names it.
if (!document.getElementById('sheen')) document.body.insertAdjacentHTML('afterbegin', '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><linearGradient id="sheen" x1="12" y1="3" x2="34" y2="46" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0.42"/><stop offset="0.42" stop-color="#fff" stop-opacity="0.04"/><stop offset="0.6" stop-opacity="0.06"/><stop offset="1" stop-opacity="0.46"/></linearGradient></defs></svg>');

/** The shapes of a picture, to stand in another drawing. */
export function Shape({ of }: { of: Layer[] }) {
  return <>{of.map(([c, d, detail], i) => <path key={i} d={d} fill={c} className={detail ? undefined : 'drawn-cut'} />)}<path d={of.map((l) => l[1]).join('')} fill="url(#sheen)" /></>;
}
export function Drawn({ of }: { of: Layer[] }) {
  return <svg viewBox="0 0 48 48" className="drawn" aria-hidden><Shape of={of} /></svg>;
}

export interface Ware { key: string; name: string; sub?: string; pic: Layer[]; on: boolean }
/** Things to buy or do as tiles of drawings, three to a row: a tap takes one, and it stays where it was, so nothing moves under a thumb. */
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
