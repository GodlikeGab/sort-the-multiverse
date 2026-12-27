/**
 * What a deck is about, in the owner's own words (owner, December 27, 2026: "a line beneath the commander, where
 * I can add tags for themes … lumra would be something like landfall, land recursion and creature tokens").
 * Anything may be written. What is offered comes from the words on the commander itself, from the other decks and
 * from the list below, which lies in the app: never from what others play, since these stand beside a deck still
 * being sorted.
 */
export const MOST = 8;
const LONG = 28;

/** The usual words for what decks do; with a pattern where a commander's own text gives it away. */
const THEMES: [string, RegExp?][] = [
  ['Landfall', /whenever .{0,40}\blands? .{0,30}enters|\blands? .{0,60}(to|onto) the battlefield/i], ['Lands matter', /number of lands|for each land|lands you control|additional land/i],
  ['Land recursion', /(land cards?|lands?) .{0,40}from your graveyard|return all land cards/i], ['Land tokens'], ['Big mana', /double .{0,30}mana|add (ten|seven|x mana)|that much mana/i], ['Ramp'],
  ['Creature tokens', /creates?\b[^.]*creature tokens?/i], ['Go wide', /creatures you control get \+/i], ['Go tall'], ['Treasure', /treasure/i], ['Food', /\bfood\b/i], ['Clues', /\bclues?\b|investigate/i], ['Blood', /blood token/i], ['Copies', /copy of|copies/i], ['Clones', /enters? .{0,20}as a copy|becomes a copy/i], ['Populate', /populate/i],
  ['+1/+1 counters', /\+1\/\+1 counter/i], ['-1/-1 counters', /-1\/-1 counter/i], ['Counters', /proliferate|kinds? of counter|for each counter/i], ['Proliferate', /proliferate/i], ['Infect', /infect|toxic|poison/i], ['Experience', /experience counter/i], ['Energy', /\{E\}|energy/i],
  ['Graveyard', /graveyard/i], ['Reanimator', /creature cards? .{0,40}from (your|a) graveyard .{0,20}(to|onto) the battlefield/i], ['Self-mill', /(^|[\s,])mill |you mill/i], ['Mill', /(opponent|player)s? mills?/i], ['Flashback', /flashback/i], ['Dredge'], ['Exile matters', /cards? .{0,20}(you own )?in exile/i], ['Play from exile', /exile .{0,60}(you may|may) (play|cast)/i],
  ['Sacrifice', /\bsacrifices?\b/i], ['Aristocrats', /whenever .{0,50}\bdies\b/i], ['Death triggers', /\bdies\b/i], ['Drain', /loses? .{0,12}life .{0,40}you gain/i],
  ['Blink', /exile .{0,60}(then )?return (it|that|them|those)/i], ['Enters the battlefield'], ['Bounce', /return .{0,60}to (its|their) owner['’]s hand/i], ['Flash', /\bflash\b/i], ['Untap', /\buntap\b/i], ['Tap effects', /becomes? tapped|tap an untapped/i],
  ['Spellslinger', /instant (or|and) sorcery|noncreature spell/i], ['Storm', /\bstorm\b/i], ['Cascade', /cascade|discover/i], ['Free spells', /without paying/i], ['Topdeck', /top (card )?of your library/i], ['Card draw', /whenever you draw|draws? (two|three|x|that many) cards/i], ['Discard', /discards?\b/i], ['Wheels', /discards? (their|your) hand/i], ['Big hand', /cards in (your|their) hand|maximum hand size/i],
  ['Artifacts', /\bartifacts?\b/i], ['Enchantments', /\benchantments?\b/i], ['Auras', /\bauras?\b/i], ['Equipment', /\bequipment\b|equipped/i], ['Voltron', /equipped|enchanted creature|commander damage/i], ['Vehicles', /\bvehicles?\b|\bcrew/i], ['Sagas', /\bsagas?\b/i], ['Shrines', /\bshrines?\b/i], ['Planeswalkers', /\bplaneswalkers?\b/i], ['Legends', /legendary (creature|permanent|spell)/i], ['Historic', /historic/i],
  ['Combat', /attacks?\b|combat/i], ['Extra combats', /additional combat/i], ['Extra turns', /extra turn/i], ['Double strike', /double strike/i], ['Unblockable', /can['’]t be blocked/i], ['Flying', /creatures? .{0,20}with flying/i], ['Trample'], ['Deathtouch', /deathtouch/i], ['Haste'], ['Big creatures', /power (4|5|6|7) or greater|greatest power/i], ['Small creatures', /power (1|2) or less/i], ['Toughness matters', /toughness (greater|instead|rather)|to (its|their) toughness/i], ['Fight', /\bfights?\b/i], ['Goad', /\bgoad/i], ['Ninjutsu', /ninjutsu/i], ['Mutate', /mutate/i], ['Face down', /face[- ]down|morph|manifest|disguise|cloak/i], ['Transform', /\btransforms?\b/i], ['Pillow fort', /can['’]t attack you/i],
  ['Burn', /deals? (\d+|x|that much) damage to (any target|each|target (player|opponent))/i], ['Lifegain', /gains? .{0,14}life/i], ['Pay life', /pay .{0,8}life/i], ['Group hug', /each player (draws|may|gains)/i], ['Group slug', /each opponent loses|deals .{0,20}damage to each (player|opponent)/i], ['Politics', /tempting offer|\bvotes?\b|target opponent (may|chooses)/i], ['Monarch', /monarch/i], ['Theft', /gain control of|cards? you don['’]t own/i], ['Chaos', /at random/i], ['Coin flips', /flips? .{0,8}coins?/i], ['Dice', /\brolls?\b/i], ['Mini-games'],
  ['Control'], ['Stax'], ['Midrange'], ['Aggro'], ['Combo'], ['Tempo'], ['Toolbox', /search your library for (a|an) (creature|artifact|enchantment)/i], ['Removal'], ['Board wipes', /destroy all/i], ['Protection', /indestructible|hexproof/i], ['Party', /\bparty\b/i], ['Dungeons', /dungeon|initiative/i], ['Snow', /\bsnow\b/i], ['Colorless', /\bcolorless\b/i], ['Five colors'], ['Budget'], ['Flavor first'],
];
const MANY: Record<string, string> = { Elf: 'Elves', Dwarf: 'Dwarves', Wolf: 'Wolves', Werewolf: 'Werewolves', Merfolk: 'Merfolk', Ally: 'Allies', Faerie: 'Faeries', Mercenary: 'Mercenaries', Sphinx: 'Sphinxes', Phoenix: 'Phoenixes', Fox: 'Foxes', Ox: 'Oxen', Mouse: 'Mice', Octopus: 'Octopuses', Fish: 'Fish', Homunculus: 'Homunculi', Samurai: 'Samurai', Kithkin: 'Kithkin', Eldrazi: 'Eldrazi', Pegasus: 'Pegasuses', Leech: 'Leeches', Jellyfish: 'Jellyfish', Myr: 'Myr', Praetor: 'Praetors', Sheep: 'Sheep' };
const many = (t: string) => MANY[t] ?? `${t}s`;

const key = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** One tag as it is written: no comma, one space at a time, a capital at the front, not endless. */
export const tidy = (s: string) => { const t = [...s.replace(/[,;\s]+/g, ' ').trim()].slice(0, LONG).join('').trim(); return t && t[0].toUpperCase() + t.slice(1); };
/** The tags with what was typed added: several at once between commas, none twice, no more than fit. A theme of the list is written as it is there. */
export function withTags(have: string[], typed: string): string[] {
  const out = [...have];
  for (const s of typed.split(/[,;\n]/)) {
    const t = tidy(s), of = THEMES.find(([n]) => key(n) === key(t))?.[0] ?? t;
    if (of && out.length < MOST && !out.some((x) => key(x) === key(of))) out.push(of);
  }
  return out;
}
/** What the words on a commander speak of: the creatures it names, then its themes. */
export function toldBy(cards: { name: string; typeLine: string | null; oracleText?: string | null; faces?: { oracleText?: string | null }[] | null }[]): string[] {
  const out = new Set<string>();
  for (const c of cards) {
    let text = [c.oracleText, ...(c.faces ?? []).map((f) => f.oracleText)].filter(Boolean).join('\n').replace(/\([^)]*\)/g, ''); // not the reminders
    for (const n of [c.name, ...c.name.split(' // '), c.name.split(',')[0]]) text = text.split(n).join('this');
    for (const t of (c.typeLine ?? '').split('//')[0].split('—')[1]?.trim().split(/\s+/) ?? []) if (new RegExp(`\\b(${t}|${many(t)})\\b`).test(text)) out.add(many(t));
    for (const [n, re] of THEMES) if (re?.test(text)) out.add(n);
  }
  return [...out];
}
/** What to offer: with something typed what fits it, the start of a word first; with nothing what the commander tells, then the tags of the other decks. */
export function offer(typed: string, have: string[], told: string[], others: string[]): string[] {
  const q = key(typed), not = new Set(have.map(key)), all = new Map<string, string>();
  for (const t of q ? [...others, ...told, ...THEMES.map(([n]) => n)] : [...told, ...others]) if (!not.has(key(t)) && !all.has(key(t))) all.set(key(t), t);
  if (!q) return [...all.values()].slice(0, 12);
  const at = (k: string) => (k.startsWith(q) ? 0 : k.split(/[\s/-]+/).some((w) => w.startsWith(q)) ? 1 : q.length > 2 && k.includes(q) ? 2 : 9);
  return [...all].map(([k, t]) => [at(k), t] as const).filter(([n]) => n < 9).sort((a, b) => a[0] - b[0]).slice(0, 10).map(([, t]) => t);
}
