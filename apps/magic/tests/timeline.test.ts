import assert from 'node:assert/strict';
import { test } from '../../../shared/tests/phone';

const load = () => Promise.all([import('../wizards'), import('../timeline')]);
const ARTICLE = `<h1>Secret Lair: Set Phasers to Superdrop</h1><nav>News</nav><article><p>Announcements</p><time>Oct 27, 2026</time><p>It arrives on <b>November 9</b>, the pre-queue is open until November 20, 2026.</p>
<h2>Secret Lair x Star Trek™: Assimilation</h2><magic-card caption="Suture Priest<br>as &quot;PsychoMatrix&quot;" face="https://media.wizards.com/a.webp" back=""></magic-card><magic-card face="https://media.wizards.com/b.webp" caption="Elas <i>il</i>-Kor, Sadistic Pilgrim<br>as &quot;D'k Tahg&quot;"></magic-card>
<p><b>Contents</b>:</p><ul><li>1x Suture Priest as "PsychoMatrix"</li><li>New-to-Magic design</li><li>2x Elas <i>il</i>-Kor, Sadistic Pilgrim as "D'k Tahg"</li></ul><p><b>Price</b>:</p><ul><li>Non-foil: $29.99 USD</li><li>Foil: $39.99 USD</li></ul>
<h2>The Everything Bundle</h2><p>Contents:</p><ul><li>1x Secret Lair x Star Trek: Assimilation Foil Edition</li></ul></article>`;

test('A Secret Lair article: its day, its drops, their cards with names, pictures and prices; bundles are left out', async () => {
  const [{ readSale }] = await load(), s = readSale(ARTICLE, 'x')!;
  assert.equal(s.title, 'Set Phasers to Superdrop');
  assert.equal(s.date, '2026-11-09');
  assert.deepEqual(s.drops, [{ name: 'Star Trek: Assimilation', usd: 29.99, foil: 39.99, cards: [
    { name: 'Suture Priest', n: 1, as: 'PsychoMatrix', face: 'https://media.wizards.com/a.webp' },
    { name: 'Elas il-Kor, Sadistic Pilgrim', n: 2, as: "D'k Tahg", face: 'https://media.wizards.com/b.webp' },
  ] }]);
  assert.equal(readSale('<h1>Not found</h1>', 'x'), null);
});

test('A day without its year is the next one, also over New Year', async () => {
  const [{ datesIn }] = await load();
  assert.deepEqual(datesIn('On January 11, or Dec 28, or March 2, 2026.', '2026-12-20').map((d) => d.day), ['2027-01-11', '2026-12-28', '2026-03-02']);
});

test('What Wizards say is coming, and the sales in their list', async () => {
  const [{ setsAhead, comingSoon, lairLeads }] = await load();
  const page = '<a>Coming Soon</a><ul><li>Nauctis</li><li>Marvel: Darkhold Destiny</li></ul><a>Available Now</a><h2>Upcoming Sets</h2><div><span>February 5, 2027</span> <h3>Nauctis</h3><a>Learn More</a></div><div><span>April 9, 2027</span><h3>Magic: The Gathering® | Marvel: Darkhold Destiny</h3>';
  assert.deepEqual(comingSoon(page), ['Nauctis', 'Marvel: Darkhold Destiny']);
  assert.deepEqual(setsAhead(page), [{ date: '2027-02-05', name: 'Nauctis' }, { date: '2027-04-09', name: 'Marvel: Darkhold Destiny' }]);
  const list = (slug: string, t: string) => `<a class="x" href="/en/news/announcements/${slug}"><h3 class="y">${t}</h3></a>`;
  assert.deepEqual(lairLeads(list('secret-lair-doom', 'Secret Lair Announces: Doomsdrop') + list('secret-lair-update-manufacturing-delay', 'Secret Lair Update') + list('brackets', 'Commander Brackets')), [{ kind: 'announcements', slug: 'secret-lair-doom', title: 'Secret Lair Announces: Doomsdrop' }]);
});

const set = (code: string, name: string, date: string, x = {}) => ({ code, name, date, icon: 'i.svg', type: 'expansion', cards: 9, ...x });
test('A year: each set once, a question mark until it is known, and its place taken when it is', async () => {
  const [, { stopsOf, yearNow, known }] = await load(), w = { ahead: (await known()).ahead, sales: [{ slug: 's', date: '2027-02-05', title: 'A sale', drops: [] }] };
  const sets = [set('nau', 'Nauctis: The Sunken Realm', '2027-02-05'), set('nac', 'Nauctis: The Sunken Realm Commander', '2027-02-05', { type: 'commander', parent: 'nau' }), set('tnau', 'Tokens', '2027-02-05', { type: 'token', parent: 'nau' }), set('old', 'Star Trek', '2026-11-13')];
  const of = (xs = sets) => stopsOf(2027, xs, w, '2026-12-27', new Map([['nau', 7]])).map((s) => `${s.kind} ${s.name}`);
  assert.deepEqual(of(), ['set Nauctis: The Sunken Realm', 'sale A sale', 'set Marvel: Darkhold Destiny', 'set Kamigawa: Titanbreach', 'open Unannounced', 'set Zhalfir', 'open Unannounced']);
  assert.equal(stopsOf(2027, sets, w, '2026-12-27', new Map([['nau', 7]]))[0].note, '7 cards revealed');
  // Known under another name on the same day, and a set in one of the open places.
  const later = of([...sets, set('mdd', 'Darkhold Destiny', '2027-04-09'), set('new', 'Something New', '2027-08-13')]);
  assert.deepEqual(later, ['set Nauctis: The Sunken Realm', 'sale A sale', 'set Darkhold Destiny', 'set Kamigawa: Titanbreach', 'set Something New', 'set Zhalfir', 'open Unannounced']);
  assert.equal(yearNow(sets, w, '2026-12-27'), 2027);
  assert.equal(yearNow(sets, { ...w, sales: [{ slug: 'd', date: '2026-12-28', title: '', drops: [] }] }, '2026-12-27'), 2026);
});

test('The sales that came with the app are whole', async () => {
  const [, { known }] = await load(), { sales } = await known();
  assert.ok(sales.length > 140);
  assert.equal(new Set(sales.map((s) => s.slug)).size, sales.length);
  for (const s of sales) {
    assert.match(s.date, /^20\d\d-\d\d-\d\d$/);
    assert.ok(s.title && s.drops.length, s.slug);
    for (const d of s.drops) assert.ok(d.name && d.cards.length && d.cards.every((c) => c.num || c.name), `${s.slug}: ${d.name}`);
  }
});
