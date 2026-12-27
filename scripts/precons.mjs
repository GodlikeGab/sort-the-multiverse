/**
 * Writes apps/magic/precons.json: every official Commander deck with the printings in it.
 *
 *   git clone --depth 1 https://github.com/taw/magic-preconstructed-decks-data /tmp/precons
 *   node scripts/precons.mjs /tmp/precons/decks_v2.json
 *
 * The lists are the ones the Magic community keeps (taw/magic-preconstructed-decks). Every printing is
 * asked for on Scryfall by its set and number, one request a second, and checked against the name in the
 * list; answers are kept beside the source, so a second run only asks for what is new. Run it when new
 * decks have come out.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const src = process.argv[2], kept = `${src}.scryfall.json`;
const decks = JSON.parse(readFileSync(src, 'utf8')).filter((d) => d.type === 'Commander Deck' && d.commander.length);
const got = existsSync(kept) ? JSON.parse(readFileSync(kept, 'utf8')) : {};
const key = (c) => `${c.set_code} ${c.number}`;
const front = (n) => n.split(' // ')[0];

async function ask(keys) {
  for (let i = 0; i < keys.length; i += 75) {
    const part = keys.slice(i, i + 75);
    const res = await fetch('https://api.scryfall.com/cards/collection', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'precon-lists/1.0' },
      body: JSON.stringify({ identifiers: part.map((k) => ({ set: k.split(' ')[0], collector_number: k.split(' ')[1] })) }),
    });
    if (!res.ok) throw new Error(`Scryfall said ${res.status}. What came is kept; run it again later.`);
    for (const k of part) got[k] = null;
    for (const c of (await res.json()).data) got[`${c.set} ${c.collector_number}`] = { name: c.name, ci: c.color_identity.join('') };
    writeFileSync(kept, JSON.stringify(got));
    await new Promise((ok) => setTimeout(ok, 1000));
  }
}
const all = new Map(decks.flatMap((d) => [...d.commander, ...d.cards]).map((c) => [key(c), c.name]));
await ask([...all.keys()].filter((k) => !(k in got)));
// The source calls the front of a card with two sides 12a; Scryfall calls the card 12.
const plain = (k) => k.replace(/(\d)a$/, '$1');
await ask([...all.keys()].filter((k) => !got[k] && !(plain(k) in got)).map(plain));
const bare = (s) => front(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const find = (c) => [key(c), plain(key(c))].find((k) => got[k] && bare(got[k].name) === bare(c.name));

const lost = new Map();
const list = (cards) => {
  const sets = new Map();
  for (const c of cards) {
    const k = find(c);
    if (!k) { lost.set(key(c), c.name); continue; }
    const [set, number] = k.split(' ');
    if (!sets.has(set)) sets.set(set, []);
    sets.get(set).push(`${number}${c.foil ? '*' : ''}${c.count > 1 ? `+${c.count}` : ''}`);
  }
  return [...sets].map(([s, n]) => `${s}:${n.join(',')}`).join(';');
};
const out = decks.sort((a, b) => b.release_date.localeCompare(a.release_date) || a.name.localeCompare(b.name)).map((d) => {
  const ci = d.commander.map((c) => got[find(c)]?.ci ?? '').join('');
  return [d.name, d.set_name, d.release_date, d.commander.map((c) => got[find(c)]?.name ?? c.name).join('|'), [...'WUBRG'].filter((c) => ci.includes(c)).join(''), `${list(d.commander)}|${list(d.cards)}`];
});
writeFileSync('apps/magic/precons.json', `[\n${out.map((d) => JSON.stringify(d)).join(',\n')}\n]\n`);
console.log(`${out.length} decks, ${all.size} printings`);
if (lost.size) console.log(`Not on Scryfall as the list has them (${lost.size}):`, [...lost].slice(0, 60).map((x) => x.join(' ')).join('; '));
