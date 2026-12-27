/**
 * Writes apps/magic/wizards.json: the sets Wizards of the Coast have announced with their days, and every
 * Secret Lair sale so far with its drops and the printings in them.
 *
 *   git clone --depth 1 https://github.com/taw/magic-preconstructed-decks-data /tmp/precons
 *   node --experimental-strip-types scripts/drops.mjs /tmp/precons/decks_v2.json
 *
 * The day of a sale, its name and its prices are read from Wizards' own articles (`apps/magic/wizards.ts`,
 * the same code the app reads new ones with); which printings are in a drop comes from the list the Magic
 * community keeps. A drop without an article stands on the day of that list. Pages fetched are kept beside
 * the source. The app finds later sales by itself; running this again gives it their exact printings.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { NOT_A_SALE, plainName, readSale, setsAhead } from '../apps/magic/wizards.ts';

const src = process.argv[2], kept = `${src}.pages`, SITE = 'https://magic.wizards.com/en';
mkdirSync(kept, { recursive: true });
async function page(url, name, again = false) {
  const file = `${kept}/${name}.html`;
  if (!again && existsSync(file)) return readFileSync(file, 'utf8');
  const res = await fetch(url, { headers: { 'User-Agent': 'drop-lists/1.0' } });
  if (!res.ok) { console.log(`${res.status} ${url}`); return ''; }
  const html = await res.text();
  writeFileSync(file, html);
  await new Promise((ok) => setTimeout(ok, 300));
  return html;
}

const ahead = setsAhead(await page(`${SITE}/products`, '-products', true));
const map = await page('https://magic.wizards.com/sitemap.xml', '-sitemap', true);
const slugs = [...new Set([...map.matchAll(/\/en\/news\/(announcements|feature)\/([\w-]+)</g)].filter((m) => /secret-lair|superdrop|chaos-vault|doomsdrop|spinner-rack|secretversary|spookydrop/.test(m[2]) && !NOT_A_SALE.test(m[2])).map((m) => `${m[1]}/${m[2]}`))];
const sales = [];
for (const s of slugs) { const x = readSale(await page(`${SITE}/news/${s}`, s.replace('/', '--')), s.split('/')[1]); if (x) sales.push(x); }

/** Some names are said differently in the two places. */
const short = (n) => plainName(n.replace(/['’]s\b|\.(?=\w\.)|(?<=\.\w)\./g, '')).split(' ').filter((w) => !['the', 'a', 'and', 'furbys'].includes(w)).join(' ');
const every = JSON.parse(readFileSync(src, 'utf8')).filter((d) => d.type === 'Secret Lair Drop' || (d.set_code === 'sld' && ['Commander Deck', 'Dandan Deck'].includes(d.type)));
const FOIL = / (?:(?:Double Rainbow|Rainbow|Galaxy|Confetti|Halo|Raised|Textured|Traditional|Dazzle|Pool Party|Out of Sight) )?(?:Foil Etched|Etched Foil|Foil) Edition$/;
const lists = new Map();
for (const d of every) {
  const name = d.name.replace(FOIL, '') || d.name, all = [...d.commander, ...d.cards];
  if (!all.length || (lists.has(short(name)) && FOIL.test(d.name))) continue;
  const nums = [...new Set(all.map((c) => (c.set_code === 'sld' ? '' : `${c.set_code}:`) + c.number))];
  lists.set(short(name), { name, date: d.release_date, nums, deck: d.type !== 'Secret Lair Drop' });
}
const used = new Set();
const take = (name) => {
  const k = short(name), hit = lists.has(k) ? [k] : [...lists.keys()].filter((x) => x.startsWith(`${k} `) && k.length > 6);
  hit.forEach((x) => used.add(x));
  return hit.length ? [...new Set(hit.flatMap((x) => lists.get(x).nums))] : null;
};
const alone = [];
for (const s of sales) {
  if (!s.drops.length) { // a deck, or a kit: named in the title
    const t = ` ${short(s.title)} `, k = [...lists.keys()].filter((x) => x.length > 5 && t.includes(` ${x} `) && Math.abs(Date.parse(lists.get(x).date) - Date.parse(s.date)) < 120 * 86400_000).sort((a, b) => b.length - a.length)[0];
    if (k) { used.add(k); s.drops.push({ name: lists.get(k).name, nums: lists.get(k).nums, cards: [] }); }
    continue;
  }
  for (const d of s.drops) { const n = take(d.name); if (n) d.nums = n; else alone.push(`${s.date} ${d.name}`); }
}
// The same drops told twice (a teaser, then the superdrop): the larger one stands.
const told = sales.filter((s) => s.drops.length && !sales.some((o) => o !== s && Math.abs(Date.parse(o.date) - Date.parse(s.date)) < 45 * 86400_000 && (o.drops.length > s.drops.length || (o.drops.length === s.drops.length && o.slug < s.slug)) && s.drops.every((d) => o.drops.some((x) => short(x.name) === short(d.name)))));
// Drops nobody wrote about: together with what came on the same day.
const byDay = new Map();
for (const [k, l] of lists) if (!used.has(k)) byDay.set(l.date, [...(byDay.get(l.date) ?? []), l]);
for (const [date, ls] of byDay) {
  const near = told.find((s) => Math.abs(Date.parse(s.date) - Date.parse(date)) <= 2 * 86400_000 && s.drops.length > 1);
  if (near) { near.drops.push(...ls.map((l) => ({ name: l.name, nums: l.nums, cards: [] }))); continue; }
  const heads = new Set(ls.map((l) => l.name.split(': ')[0]));
  told.push({ slug: `${date}-${plainName(ls[0].name).replace(/ /g, '-')}`, date, title: ls.length === 1 ? ls[0].name : heads.size === 1 ? [...heads][0] : ls.length === 2 ? `${ls[0].name} and ${ls[1].name}` : `Secret Lair, ${ls.length} drops`, drops: ls.map((l) => ({ name: l.name, nums: l.nums, cards: [] })) });
}
const line = (s) => [s.slug, s.date, s.title, s.drops.map((d) => [d.name, d.nums ? d.nums.join(',') : d.cards.map((c) => `=${c.name}`).join('|'), ...(d.usd || d.foil ? [d.usd ?? 0, d.foil ?? 0] : [])])];
told.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
writeFileSync('apps/magic/wizards.json', `{"at":"${new Date().toISOString().slice(0, 10)}","ahead":${JSON.stringify(ahead.map((a) => [a.date, a.name]))},"sales":[\n${told.map((s) => JSON.stringify(line(s))).join(',\n')}\n]}\n`);
console.log(`${ahead.length} sets announced, ${told.length} sales, ${told.reduce((n, s) => n + s.drops.length, 0)} drops`);
if (alone.length) console.log(`By name only, no printings known (${alone.length}):`, alone.join('; '));
