/** What two states of the app's lists (lists.mjs) differ in: what is new, and what a careless source or a page that did not load would have thrown away. */
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '');
const drops = (w) => new Map(w.sales.flatMap(([, , , ds]) => ds.map(([name, has]) => [plain(name), { name, printed: /\d/.test(has) && !has.startsWith('=') }])));
const decks = (l) => new Map(l.map(([name, set]) => [plain(name + set), `${name} (${set})`]));
const missing = (a, b) => [...a.keys()].filter((k) => !b.has(k));
/** A name or two is corrected now and then; more at once is a fault. */
const FEW = 2;

export function lost(was, is, today = new Date().toISOString().slice(0, 10)) {
  const out = [], a = drops(was.wizards), b = drops(is.wizards);
  const gone = missing(a, b), bare = [...a].filter(([k, d]) => d.printed && b.has(k) && !b.get(k).printed).map(([k]) => k);
  if (gone.length > FEW) out.push(`${gone.length} Secret Lair drops: ${gone.slice(0, 6).map((k) => a.get(k).name).join(', ')}`);
  if (bare.length > FEW) out.push(`the printings of ${bare.length} Secret Lair drops: ${bare.slice(0, 6).map((k) => a.get(k).name).join(', ')}`);
  if (!is.wizards.ahead.length && was.wizards.ahead.some(([day]) => day > today)) out.push('the sets that are announced');
  for (const [k, what] of [['precons', 'Commander decks'], ['side', 'other decks']]) {
    const x = decks(was[k]), g = missing(x, decks(is[k]));
    if (g.length > FEW) out.push(`${g.length} ${what}: ${g.slice(0, 6).map((n) => x.get(n)).join(', ')}`);
  }
  return out;
}

export function news(was, is) {
  const out = [], a = drops(was.wizards), b = drops(is.wizards);
  const known = new Map(was.wizards.ahead.map(([day, name]) => [name, day]));
  for (const [day, name] of is.wizards.ahead) if (known.get(name) !== day) out.push(`Set: ${name}, ${day}`);
  for (const [k, d] of b) if (!a.has(k)) out.push(`Secret Lair: ${d.name}`); else if (d.printed && !a.get(k).printed) out.push(`Secret Lair, now with its cards: ${d.name}`);
  for (const k of ['precons', 'side']) { const x = decks(was[k]); for (const [n, name] of decks(is[k])) if (!x.has(n)) out.push(`Deck: ${name}`); }
  // Anything else (a day, a price, a printing put right) counts as well: it only has no name of its own.
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  if (!out.length && !(same(was.wizards.ahead, is.wizards.ahead) && same(was.wizards.sales, is.wizards.sales) && same(was.precons, is.precons) && same(was.side, is.side))) out.push('Small corrections');
  return out;
}
