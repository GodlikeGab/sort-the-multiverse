/** The basic land of each color, and the one of none. */
export const BASICS: Record<string, string> = { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest', C: 'Wastes' };
/** The places a deck still has, shared among its basic lands by how often its cards ask for each color. */
export function shareLands(colors: string[], costs: (string | null)[], places: number): Record<string, number> {
  const asked = new Map(colors.map((c) => [c, 0]));
  for (const cost of costs) {
    for (const [, sign] of (cost ?? '').matchAll(/\{([^}]+)\}/g)) {
      const mine = sign.split('/').filter((c) => asked.has(c));
      for (const c of mine) asked.set(c, asked.get(c)! + 1 / mine.length);
    }
  }
  const sum = [...asked.values()].reduce((a, b) => a + b, 0);
  const exact = colors.map((c) => ({ c, x: (places * (sum ? asked.get(c)! : 1)) / (sum || colors.length) }));
  const out = new Map(exact.map(({ c, x }) => [c, Math.floor(x)]));
  // What rounding down left over goes where it took the most away.
  const over = places - [...out.values()].reduce((a, b) => a + b, 0);
  for (const { c } of exact.sort((a, b) => (b.x % 1) - (a.x % 1)).slice(0, over)) out.set(c, out.get(c)! + 1);
  return Object.fromEntries(colors.map((c) => [BASICS[c], out.get(c)!]));
}
