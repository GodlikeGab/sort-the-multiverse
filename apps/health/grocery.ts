/**
 * A shopping list for the week's picked meals: every recipe's protein, carb, fat,
 * vegetables and sauce ingredients, scaled to the portions cooked and added up across
 * meals. Weighed parts (protein, carbs) are estimates from a per-portion amount the
 * owner can change; vegetables use typical per-portion weights; sauce lines are read
 * from the recipe text. Everything is rounded up to what you would buy.
 */
import { mealFor } from './mealdata';
import { mixParts } from './mealmix';
import { recipeFor } from './mealrecipe';

export const SECTIONS = ['Meat and fish', 'Produce', 'Carbs', 'Dairy and eggs', 'Pantry', 'Spices'] as const;
export type Section = (typeof SECTIONS)[number];

export interface GroceryItem { key: string; name: string; section: Section; amount: string; meals: number[] }
export interface GroceryOptions { portions: number; /** Portions of particular meals, by id. */ per?: Record<string, number>; proteinG: number; carbG: number }
export const GROCERY_DEFAULTS = { proteinG: 150, carbG: 75 };

/* ---------- accumulating ---------- */

type Dim = 'count' | 'g' | 'tsp' | 'bunch' | 'clove' | 'inch' | 'can' | 'jar' | 'head';
interface Acc { key: string; name: string; section: Section; amt: Partial<Record<Dim, number>>; unitG?: number; unit?: string; meals: Set<number>; note?: string }

class List {
  items = new Map<string, Acc>();
  add(key: string, name: string, section: Section, dim: Dim | null, n: number, meal: number, extra: { unitG?: number; unit?: string; note?: string } = {}) {
    let a = this.items.get(key);
    if (!a) { a = { key, name, section, amt: {}, meals: new Set(), ...extra }; this.items.set(key, a); }
    if (dim && n > 0) a.amt[dim] = (a.amt[dim] ?? 0) + n;
    a.meals.add(meal);
  }
}

/* ---------- produce that sauces and vegetable lists share ---------- */

interface Prod { key: string; name: string; dim: Dim; unitG?: number; unit?: string; cupG?: number }
const P = (key: string, name: string, dim: Dim, unitG?: number, unit?: string, cupG?: number): Prod => ({ key, name, dim, unitG, unit, cupG });
/** First match wins; tested on a lowercased ingredient name. */
const PRODUCE: [RegExp, Prod][] = [
  [/lime leaves|makrut/, P('limeleaf', 'Makrut lime leaves', 'count')],
  [/curry leaves/, P('curryleaf', 'Curry leaves', 'count')],
  [/\blimes?\b/, P('lime', 'Limes', 'count')],
  [/lemongrass/, P('lemongrass', 'Lemongrass', 'count', undefined, 'stalk')],
  [/\blemons?\b/, P('lemon', 'Lemons', 'count')],
  [/\boranges?\b/, P('orange', 'Oranges', 'count')],
  [/scallions?|green onions?|spring onions?/, P('scallion', 'Scallions', 'count', 15)],
  [/red onions?/, P('redonion', 'Red onions', 'count', 150)],
  [/shallots?/, P('shallot', 'Shallots', 'count', 40)],
  [/\bonions?\b/, P('onion', 'Onions', 'count', 150)],
  [/\bgarlic\b/, P('garlic', 'Garlic', 'clove')],
  [/\bginger\b/, P('ginger', 'Ginger', 'inch')],
  [/jalape/, P('jalapeno', 'Jalapeños', 'count', 15)],
  [/poblano/, P('poblano', 'Poblano peppers', 'count', 120)],
  [/thai chil|bird.?s.eye|serrano|habanero|scotch bonnet|fresno|(fresh|green|red) chil(i|e|ies)\b|^chil(i|e|ies)$/, P('chili', 'Fresh chilies', 'count', 10)],
  [/cherry tomato/, P('cherrytom', 'Cherry tomatoes', 'g')],
  [/tomatillo/, P('tomatillo', 'Tomatillos', 'count', 60)],
  [/\btomato(es)?\b/, P('tomato', 'Tomatoes', 'count', 120)],
  [/cilantro|coriander leaves/, P('cilantro', 'Cilantro', 'bunch')],
  [/parsley/, P('parsley', 'Parsley', 'bunch')],
  [/\bmint\b/, P('mint', 'Mint', 'bunch')],
  [/thai basil|holy basil/, P('thaibasil', 'Thai basil', 'bunch')],
  [/\bbasil\b/, P('basil', 'Basil', 'bunch')],
  [/\bdill\b/, P('dill', 'Dill', 'bunch')],
  [/chives/, P('chives', 'Chives', 'bunch')],
  [/tarragon/, P('tarragon', 'Tarragon', 'bunch')],
  [/\bthyme\b/, P('thyme', 'Thyme', 'bunch')],
  [/rosemary/, P('rosemary', 'Rosemary', 'bunch')],
  [/\bsage\b/, P('sage', 'Sage', 'bunch')],
  [/oregano/, P('oregano', 'Oregano', 'bunch')],
  [/fresh herbs|^herbs$/, P('herbs', 'Fresh herbs (your choice)', 'bunch')],
  [/spinach/, P('spinach', 'Spinach', 'g', undefined, undefined, 30)],
  [/mushrooms?|shiitake|cremini/, P('mushroom', 'Mushrooms', 'g', undefined, undefined, 70)],
  [/\bokra\b/, P('okra', 'Okra', 'g', undefined, undefined, 100)],
  [/zucchini/, P('zucchini', 'Zucchini', 'count', 200)],
  [/^eggplants?$/, P('eggplant', 'Eggplants', 'count', 400)],
  [/avocado/, P('avocado', 'Avocados', 'count', 150)],
  [/cucumber/, P('cucumber', 'Cucumbers', 'count', 300)],
  [/pineapple/, P('pineapple', 'Pineapple', 'count', 1000)],
  [/mango/, P('mango', 'Mangoes', 'count', 300)],
  [/\bapples?\b/, P('apple', 'Apples', 'count', 180)],
  [/\bpears?\b/, P('pear', 'Pears', 'count', 180)],
  [/carrots?/, P('carrot', 'Carrots', 'count', 70)],
  [/celery/, P('celery', 'Celery', 'count', 50, 'stalk')],
  [/(bell|sweet|red|green|yellow) peppers?|^peppers?$/, P('bell', 'Bell peppers', 'count', 160)],
];
/** Fresh herbs are listed in bunches; these, measured in spoons, are the dried kind. */
const DRIED_IF_SPOON = /^(dried )?(oregano|thyme|thyme leaves|rosemary|sage|marjoram)$/;

function produceFor(name: string): Prod | null {
  if (/powder|flakes|paste|sauce|ketchup|juice concentrate|crisp|oil|jam|dried|pickled|canned|crushed tomato|diced tomato|sun-dried|roasted|piquillo|purée|puree|seeds?$|ground|kosho|pulp/.test(name)) return null;
  return PRODUCE.find(([re]) => re.test(name))?.[1] ?? null;
}

/* ---------- vegetables of a meal (per portion) ---------- */

type VegPart = [string, number, Dim?]; // produce name (looked up in PRODUCE) or a plain name, amount per portion, dimension (default g)
interface VegRule { re: RegExp; parts?: VegPart[]; g?: number; unitG?: number; unit?: string; section?: Section; name?: string; dim?: Dim }
const VEG: VegRule[] = [
  { re: /peppers and onions/, parts: [['bell pepper', 80], ['onion', 50]] },
  { re: /cilantro and mint/, parts: [['cilantro', 0.12, 'bunch'], ['mint', 0.12, 'bunch']] },
  { re: /cilantro and parsley/, parts: [['cilantro', 0.12, 'bunch'], ['parsley', 0.12, 'bunch']] },
  { re: /cucumber raita/, parts: [['cucumber', 60], ['@Plain Greek yogurt', 40]] },
  { re: /pico de gallo/, parts: [['tomato', 60], ['onion', 20], ['cilantro', 0.08, 'bunch'], ['jalapeño', 0.15, 'count'], ['lime', 0.15, 'count']] },
  { re: /mango salsa/, parts: [['mango', 60], ['red onion', 15], ['cilantro', 0.08, 'bunch'], ['lime', 0.15, 'count']] },
  { re: /pineapple salsa/, parts: [['pineapple', 60], ['red onion', 15], ['cilantro', 0.08, 'bunch'], ['lime', 0.15, 'count']] },
  { re: /pickled red onion/, parts: [['red onion', 30], ['@Vinegar (for pickling)', 0]] },
  { re: /pickled carrot and daikon/, parts: [['carrot', 30], ['@Daikon', 30], ['@Vinegar (for pickling)', 0]] },
  { re: /kimchi/, name: 'Kimchi', g: 50, section: 'Pantry' },
  { re: /sauerkraut/, name: 'Sauerkraut', dim: 'jar', g: 0.2, section: 'Pantry' },
  { re: /red cabbage/, name: 'Red cabbage', g: 80, unitG: 900, unit: 'head' },
  { re: /kohlrabi/, name: 'Kohlrabi', g: 90, unitG: 300 },
  { re: /parsnips?/, name: 'Parsnips', g: 100, unitG: 150 },
  { re: /pickle|pepperoncini|roasted red pepper|piquillo|seaweed salad|artichoke hearts|hearts of palm|water chestnut|bamboo shoot|baby corn/, dim: 'jar', g: 0.2, section: 'Pantry' },
  { re: /toasted seaweed|^seaweed$/, name: 'Roasted seaweed snacks or nori', dim: 'jar', g: 0.15, section: 'Pantry' },
  { re: /lettuce cups/, name: 'Butter lettuce', dim: 'head', g: 0.25 },
  { re: /romaine|^lettuce$/, dim: 'head', g: 0.25 },
  { re: /napa cabbage/, g: 80, unitG: 1000, unit: 'head' },
  { re: /^cabbage$|shredded cabbage|cabbage slaw/, name: 'Cabbage', g: 80, unitG: 900, unit: 'head' },
  { re: /^limes?$/, parts: [['lime', 0.25, 'count']] },
  { re: /^lemons?$/, parts: [['lemon', 0.25, 'count']] },
  { re: /radicchio/, g: 50, unitG: 300, unit: 'head' },
  { re: /endive/, g: 60, unitG: 120 },
  { re: /broccoli$/, g: 100, unitG: 350, unit: 'head' },
  { re: /^cauliflower$/, g: 120, unitG: 700, unit: 'head' },
  { re: /fennel/, g: 80, unitG: 250, unit: 'bulb' },
  { re: /leeks?/, name: 'Leeks', g: 60, unitG: 200 },
  { re: /daikon|korean radish/, g: 70, unitG: 500 },
  { re: /^radish(es)?$/, name: 'Radishes', dim: 'bunch', g: 0.2 },
  { re: /butternut squash/, g: 150, unitG: 1000 },
  { re: /^beets$/, g: 100, unitG: 150 },
  { re: /^turnips$/, g: 100, unitG: 150 },
  { re: /thai eggplant/, g: 80 },
  { re: /eggplant/, parts: [['eggplant', 130]] },
  { re: /zucchini/, parts: [['zucchini', 120]] },
  { re: /^okra$/, parts: [['okra', 75]] },
  { re: /^mushrooms$/, parts: [['mushrooms', 75]] },
  { re: /^spinach$|callaloo or spinach/, parts: [['spinach', 50]] },
  { re: /asparagus/, g: 90, unitG: 450, unit: 'bunch' },
  { re: /celery/, parts: [['celery', 50]] },
  { re: /scallions/, parts: [['scallion', 2, 'count']] },
  { re: /^jalapeño$/, parts: [['jalapeño', 0.5, 'count']] },
  { re: /poblano/, parts: [['poblano', 0.5, 'count']] },
  { re: /^(cilantro|mint|parsley|thai basil|basil|fresh herbs|dill)$/, parts: [['$', 0.2, 'bunch']] },
  { re: /^red onion$/, parts: [['red onion', 40]] },
  { re: /^shallots$/, parts: [['shallot', 20]] },
  { re: /^onions?$/, parts: [['onion', 75]] },
  { re: /cherry tomatoes/, parts: [['cherry tomatoes', 80]] },
  { re: /^tomato(es)?$/, parts: [['tomato', 100]] },
  { re: /tomatillos/, parts: [['tomatillo', 80]] },
  { re: /^carrots?$/, parts: [['carrot', 70]] },
  { re: /^cucumber$/, parts: [['cucumber', 100]] },
  { re: /^(bell )?peppers$/, parts: [['bell pepper', 80]] },
  { re: /^mango$/, parts: [['mango', 80]] },
  { re: /^pineapple$/, parts: [['pineapple', 80]] },
  { re: /edamame|^peas$|cauliflower rice|corn$/, g: 60, name: '', section: 'Produce' },
  { re: /spinach|arugula|kale|greens|watercress|collard|frisée|callaloo|water spinach|bok choy|gai lan|broccoli rabe/, g: 50 },
];

function addVeg(list: List, veg: string, portions: number, meal: number) {
  const v = veg.toLowerCase().trim();
  const rule = VEG.find((r) => r.re.test(v));
  const cap = veg.charAt(0).toUpperCase() + veg.slice(1);
  if (rule?.parts) {
    for (const [what, per, dim = 'g'] of rule.parts) {
      if (what.startsWith('@')) { list.add(what.slice(1).toLowerCase(), what.slice(1), what.includes('yogurt') ? 'Dairy and eggs' : what.includes('Vinegar') ? 'Pantry' : 'Produce', per ? 'g' : null, per * portions, meal); continue; }
      const prod = produceFor(what === '$' ? v : what);
      if (!prod) { list.add(v, cap, 'Produce', 'g', per * portions, meal); continue; }
      list.add(prod.key, prod.name, 'Produce', dim, per * portions, meal, { unitG: prod.unitG, unit: prod.unit });
    }
    return;
  }
  const name = rule?.name || (/edamame|peas/.test(v) ? `${cap} (frozen)` : cap);
  const dim = rule?.dim ?? 'g';
  list.add(`veg:${name.toLowerCase()}`, name, rule?.section ?? 'Produce', dim, (rule?.g ?? 75) * portions, meal, { unitG: rule?.unitG, unit: rule?.unit });
}

/* ---------- sauce lines ---------- */

const FR: Record<string, number> = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅛': 0.125 };
const NUM = '(?:\\d+(?:\\.\\d+)?[½⅓⅔¼¾⅛]?|[½⅓⅔¼¾⅛])';
const num = (s: string) => { const m = /^(\d+(?:\.\d+)?)?([½⅓⅔¼¾⅛])?$/.exec(s); return m ? Number(m[1] ?? 0) + (m[2] ? FR[m[2]] : 0) : NaN; };
const QTY = new RegExp(`^(${NUM})(?:\\s*[–-]\\s*(${NUM}))?\\s+`);
const VAGUE = /^(?:(\d+)\s+)?(?:a\s+)?(small |big |large |generous )?(pinch|handful|splash|squeeze|dash|drizzle|knob|sprinkle)(?:es|s)?(?:\s+of)?\s+/;
const UNIT = /^(tsp|tbsp|cups?|oz|g|kg|lb|ml|cans?|cloves?|cubes?|sprigs?|stalks?|pieces?|slices?|sheets?|inch(?:es)?|leaves|bunch(?:es)?|packets?|jars?|heads?)\b\.?\s*(?:of\s+)?/;
const TSP: Record<string, number> = { tsp: 1, tbsp: 3, cup: 48, cups: 48, ml: 0.2 };
const DESC = /^(minced|grated|chopped|sliced|diced|crushed|pounded|shredded|charred|seared|soaked|boiled|loosened|wilted|blended|melted|warmed|torn|mashed|beaten|squeezed|finely|roughly|thinly|to|for|in|with|mixed|whisked|stirred|cut|halved|quartered|peeled|seeded|rinsed|drained|plus|at|on|into|from|if|as|lightly|cooked|softened|dissolved)$/;
const SKIP = /^((coarse|kosher|sea|flaky) )?salt$|^((cracked|freshly ground|ground) )?(black )?pepper$|^((coarse|kosher|sea) )?salt and .*pepper$|^(water|ice|hot water|cold water|warm water|pasta water)$|the plan.s|\bits (sauce|juice|liquid|brine)\b|\bto taste\b|^to loosen|^as needed/;
const LEAD = /^(finely |roughly |thinly |freshly |coarsely )?(grated|minced|chopped|sliced|diced|crushed|fresh|ground|toasted|pounded|shredded|torn|small|medium|large|big)\s+/;

const SPICES = /^cloves$|cumin|paprika|coriander|turmeric|cinnamon|cardamom|cloves? ground|ground cloves|garam masala|curry powder|chili powder|chil(i|e) flakes|red pepper flakes|cayenne|oregano|thyme|rosemary|sage|marjoram|sumac|za.?atar|allspice|nutmeg|fennel seed|mustard seed|five.spice|bay lea|saffron|garlic powder|onion powder|ginger powder|ground ginger|seasoning|berbere|ras el hanout|herbes|gochugaru|white pepper|sesame seeds|peppercorn|star anise|fenugreek|\bancho\b|guajillo|dried chil|dried lime|chipotle powder|sichuan|masala|^fennel$|poppy|sazón|advieh|steak spice|filé|old bay|cajun|jerk|baharat|shichimi|togarashi|aleppo|urfa|pul biber|dukkah|mitmita|achiote|annatto|curry leaves dried|kashmiri|amchur|asafoetida|nigella|caraway|celery salt|dill seed|smoked salt|msg/;
const DAIRY = /yogurt|labneh|\bmilk\b|cream|\bbutter\b|cheese|feta|parmesan|pecorino|ricotta|mozzarella|\beggs?\b|egg whites?|egg yolks?|ghee|sour cream|buttermilk|paneer|cotija|queso|kefir|crème/;
const NOT_DAIRY = /coconut|peanut|almond butter|cashew|nut butter|oat milk|soy milk|cocoa butter/;

function sectionOf(name: string, unit: string | null): Section {
  if (DAIRY.test(name) && !NOT_DAIRY.test(name)) return 'Dairy and eggs';
  if (SPICES.test(name) && !/paste|sauce|oil|crisp/.test(name) && (unit === null || /tsp|tbsp|pinch|sprinkle|dash/.test(unit) || !DRIED_IF_SPOON.test(name))) return 'Spices';
  return 'Pantry';
}

/** "chipotles in adobo" and "chipotle in adobo" share a key. */
const keyOf = (s: string) => s.toLowerCase().replace(/^(light|low-sodium|reduced-sodium|plain|good|jarred|store-bought|dried|smooth)\s+/, '').split(' ').map((w) => (w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w)).join(' ');

function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

const AND_QTY = new RegExp(`(?<!zest|juice)\\s+and\\s+(?=${NUM}|juice|zest)`, 'i');
const EACH = new RegExp(`^(${NUM}\\s+\\w+)\\s+each\\s+(.+)$`);

/** An ingredient line in single ingredients: "1 tsp each cumin and coriander" gives "1 tsp cumin", "1 tsp coriander". */
function piecesOf(line: string): string[] {
  const out: string[] = [];
  let each: string | null = null;
  for (let seg of splitTop(line)) {
    seg = seg.replace(/\s*\([^)]*\)/g, '');
    const m = EACH.exec(seg);
    if (m) { each = m[1]; seg = m[2]; }
    else if (QTY.test(seg) || VAGUE.test(seg.toLowerCase()) || /^(juice|zest|a |an |\w+ed\b|\w+ly\b)/i.test(seg)) each = null;
    if (each) out.push(...seg.split(/\s+and\s+/).map((p) => `${each} ${p}`));
    else out.push(...seg.split(AND_QTY));
  }
  return out;
}

/** Adds one sauce ingredient (written for two) scaled by f. */
function addSauceItem(list: List, raw: string, f: number, meal: number) {
  let s = raw.toLowerCase().replace(/\s*\([^)]*\)/g, '').split(';')[0].replace(/\s+or\s+(?:\d|½|⅓|¼|¾|a |jarred|store|juice).*$/, '').trim();
  if (/^(crushed|diced) tomatoes/.test(s)) s = s.replace(/^(crushed|diced) tomatoes/, 'canned $1 tomatoes');
  if (!s || SKIP.test(s)) return;
  // juice / zest of a fruit
  const jm = new RegExp(`^(?:the )?(?:zest and juice|juice and zest|juice|zest) of (${NUM}|a|an) (.+)$`).exec(s);
  let qty: number | null = null, unit: string | null = null, vague: string | null = null;
  if (jm) { qty = jm[1] === 'a' || jm[1] === 'an' ? 1 : num(jm[1]); s = jm[2]; }
  else {
    const vm = VAGUE.exec(s);
    if (vm) { vague = `${vm[2] ?? ''}${vm[3]}`.trim(); qty = vm[1] ? Number(vm[1]) : 1; s = s.slice(vm[0].length); }
    else {
      const inch = /^(\d+)[- ]inch(?:es)?(?: piece)?(?: of)?\s+/.exec(s);
      if (inch) { qty = Number(inch[1]); unit = 'inch'; s = s.slice(inch[0].length); }
      else {
        const am = /^(a few|a couple of|a|an)\s+/.exec(s);
        const qm = QTY.exec(s);
        if (qm) { qty = num(qm[2] ?? qm[1]); s = s.slice(qm[0].length); }
        else if (am) { qty = am[1] === 'a few' ? 3 : am[1] === 'a couple of' ? 2 : 1; s = s.slice(am[0].length); }
        const um = UNIT.exec(s);
        if (um && qty !== null) { unit = um[1] === 'leaves' ? 'leaf' : um[1].replace(/(ch)es$/, '$1').replace(/s$/, ''); s = s.slice(um[0].length); }
      }
    }
  }
  // a preparation note, not an ingredient ("blended", "finely chopped", "left 10 min")
  if (qty === null && (/^\w+(ed|ly)\b|^(in|to|for|plus|then|until|with|left|let|leave|rest|serve) /.test(s) || /\d+\s*(min|hour|h)\b/.test(s))) return;
  // cut descriptors that follow the name ("onion charred in a dry pan", "spinach wilted and blended")
  s = s.replace(/^of\s+/, '').replace(/^(jarred|store-bought)\s+/, '');
  const canned = /^canned\s+/.test(s); // "canned crushed tomatoes", "canned roasted green chiles": keep the words as they are
  if (canned) s = s.replace(/^canned\s+/, '');
  else if (unit !== 'can') s = s.replace(/^ground ginger/, 'ginger powder').replace(LEAD, '').replace(LEAD, '');
  const words = s.split(/\s+/);
  const cut = canned ? -1 : words.findIndex((w, i) => i > 0 && (DESC.test(w) || (/^[a-z]{3,}ed$/.test(w) && !/^(seed|need|red)$/.test(w))));
  let name = (cut > 0 ? words.slice(0, cut) : words).join(' ').replace(/\s+(and|or)$/, '');
  name = name.replace(/[.;:]+$/, '').trim();
  if (name === 'evaporated') name = 'evaporated milk';
  if (/^water or stock$/.test(name)) name = 'stock';
  if (!name || SKIP.test(name)) return;
  const amount = (qty ?? 0) * f;

  // lemon / lime juice by the spoon → fruit
  const juice = /^(lime|lemon) juice$/.exec(name);
  if (juice && unit && TSP[unit]) { const p = produceFor(juice[1])!; list.add(p.key, p.name, 'Produce', 'count', (amount * TSP[unit]) / 6, meal); return; }

  const prod = unit === 'can' || unit === 'jar' ? null : produceFor(name);
  const spoon = unit && TSP[unit] ? amount * TSP[unit] : 0;
  if (prod && !(DRIED_IF_SPOON.test(name) && (spoon || vague === 'pinch' || qty === null))) {
    const ex = { unitG: prod.unitG, unit: prod.unit };
    if (vague) {
      const n = /handful/.test(vague) ? (/small/.test(vague) ? 0.2 : /big|large|generous/.test(vague) ? 0.35 : 0.25) * amount : 0;
      if (prod.dim === 'bunch') list.add(prod.key, prod.name, 'Produce', 'bunch', n, meal, ex);
      else if (/squeeze/.test(vague)) list.add(prod.key, prod.name, 'Produce', 'count', 0.25 * amount, meal, ex);
      else list.add(prod.key, prod.name, 'Produce', null, 0, meal, ex);
      return;
    }
    if (spoon) {
      if (prod.dim === 'bunch') list.add(prod.key, prod.name, 'Produce', 'bunch', spoon / 96, meal, ex);
      else if (prod.dim === 'clove') list.add(prod.key, prod.name, 'Produce', 'clove', spoon, meal, ex);
      else if (prod.dim === 'inch') list.add(prod.key, prod.name, 'Produce', 'inch', spoon / 3, meal, ex);
      else if (prod.unitG || prod.dim === 'g') list.add(prod.key, prod.name, 'Produce', 'g', (spoon / 48) * (prod.cupG ?? 150), meal, ex);
      else list.add(prod.key, prod.name, 'Produce', 'count', spoon / 6, meal, ex); // citrus by the spoon
      return;
    }
    if (unit === 'g' || unit === 'oz' || unit === 'lb' || unit === 'kg') {
      list.add(prod.key, prod.name, 'Produce', 'g', amount * ({ g: 1, oz: 28, lb: 454, kg: 1000 } as Record<string, number>)[unit], meal, ex);
      return;
    }
    if (prod.dim === 'bunch') list.add(prod.key, prod.name, 'Produce', 'bunch', qty === null ? 0.25 * f : unit === 'sprig' ? amount * 0.1 : unit === 'leaf' ? amount * 0.03 : unit === 'bunch' ? amount : amount * 0.25, meal, ex);
    else if (prod.dim === 'clove') list.add(prod.key, prod.name, 'Produce', 'clove', qty === null ? f : unit === 'head' ? amount * 10 : amount, meal, ex);
    else if (prod.dim === 'inch') list.add(prod.key, prod.name, 'Produce', 'inch', amount || f, meal, ex);
    else if (prod.dim === 'g') list.add(prod.key, prod.name, 'Produce', 'g', qty === null ? 50 * f : amount * 100, meal, ex);
    else list.add(prod.key, prod.name, 'Produce', 'count', qty === null ? 0.5 * f : amount, meal, ex);
    return;
  }

  // everything else: pantry, spices, dairy
  if (/^(stock|broth|chicken stock|vegetable stock|chicken broth|vegetable broth|beef stock|beef broth|dashi)$/.test(name)) name = name === 'dashi' ? 'dashi' : 'stock or broth';
  if (/^eggs?$|^egg whites?$|^egg yolks?$/.test(name)) { list.add('eggs', 'Eggs', 'Dairy and eggs', 'count', amount || 1, meal); return; }
  const section = sectionOf(name, unit ?? vague);
  const key = keyOf(name);
  const display = name.charAt(0).toUpperCase() + name.slice(1);
  if (spoon) list.add(key, display, section, 'tsp', spoon, meal);
  else if (unit === 'g' || unit === 'oz' || unit === 'lb' || unit === 'kg') list.add(key, display, section, 'g', amount * ({ g: 1, oz: 28, lb: 454, kg: 1000 } as Record<string, number>)[unit], meal);
  else if (unit === 'can') list.add(key, display, section, 'can', amount, meal);
  else if (unit === 'jar') list.add(key, display, section, 'jar', amount, meal);
  else if (unit && amount) list.add(key, display, section, 'count', amount, meal, { unit });
  else if (!vague && amount) list.add(key, display, section, 'count', amount, meal);
  else list.add(key, display, section, null, 0, meal);
}

/* ---------- carbs and protein ---------- */

type CarbRule = [RegExp, string | null, number, 'g' | 'count', string?]; // name (null: the carb's own), per portion (g dry or pieces, at a 75 g carb amount), dimension, unit word
const CARB_BUY: CarbRule[] = [
  [/congee/, 'Rice (for congee)', 40, 'g'],
  [/tortilla chips/, 'Baked tortilla chips', 40, 'g'],
  [/tostada/, 'Tostada shells', 2, 'count'],
  [/large (flour )?tortilla|^flour tortilla$|^tortilla$|lavash|paratha|roti wrap/, null, 1, 'count'],
  [/tortillas/, null, 3, 'count'],
  [/rice paper/, 'Rice paper and vermicelli', 4, 'count', 'sheet'],
  [/spring roll wrappers/, null, 4, 'count'],
  [/bao/, null, 2, 'count'],
  [/small sweet rolls/, null, 2, 'count'],
  [/pita|naan|roti|flatbread|barbari|pide|injera|crêpe|crepe|english muffin|\bbun\b|\broll\b/, null, 1, 'count'],
  [/baguette|ciabatta|sourdough|toast|bread|croutons|cornbread/, null, 2, 'count', 'slice'],
  [/gnocchi/, null, 125, 'g'],
  [/pierogi/, 'Pierogi (frozen)', 5, 'count'],
  [/crispbread/, null, 3, 'count'],
  [/arepa/, 'Precooked white cornmeal (masarepa)', 60, 'g'],
  [/plantain/, 'Plantains', 0.5, 'count'],
  [/corn on the cob/, 'Corn on the cob', 1, 'count', 'cob'],
  [/cornmeal/, 'Cornmeal', 50, 'g'],
  [/potato|yuca/, null, 250, 'g'],
  [/corn kernels|peruvian corn|hominy/, null, 120, 'g'],
  [/kidney beans/, 'Rice, plus kidney beans (a can per 2 portions)', 60, 'g'],
  [/lentils|dal/, null, 60, 'g'],
  [/oats/, null, 50, 'g'],
  [/grits|polenta/, null, 50, 'g'],
  [/okonomiyaki|cassava flour/, null, 50, 'g'],
  [/rice cakes/, null, 100, 'g'],
  [/noodle|pasta|spaghetti|linguine|penne|rigatoni|orzo|udon|soba|vermicelli|ramen|yakisoba|spätzle/, null, 75, 'g'],
  [/rice|quinoa|couscous|bulgur|farro|barley|freekeh|buckwheat/, null, 75, 'g'],
];

function carbName(carb: string) {
  return carb.replace(/\s*\([^)]*\)/g, '').replace(/^(day-old|cilantro-lime|garlic|warm)\s+/i, '').replace(/,.*$/, '').replace(/\bon the side\b/, '').trim().replace(/^./, (c) => c.toUpperCase());
}

function addCarb(list: List, carb: string, portions: number, carbG: number, meal: number) {
  const rule = CARB_BUY.find(([re]) => re.test(carb.toLowerCase()));
  if (!rule) { list.add(`carb:${carb.toLowerCase()}`, carb, 'Carbs', null, 0, meal); return; }
  const [, name, per, dim, unit] = rule;
  const display = name ?? carbName(carb);
  const scale = dim === 'g' ? carbG / 75 : 1;
  list.add(`carb:${keyOf(display)}`, display, 'Carbs', dim, per * scale * portions, meal, { unit, note: dim === 'g' && per >= 40 && !/potato|yuca|gnocchi|corn|hominy|chips|rice cakes/i.test(display + carb) ? 'dry' : undefined });
}

function addProtein(list: List, id: string, protein: string, portions: number, proteinG: number, meal: number) {
  const key = mixParts(id)?.proteinKey;
  const name = protein.replace(/\s*\((plus|weighed)[^)]*\)/, '').trim();
  if (key === 'eg' || /^eggs/i.test(name)) { list.add('eggs', 'Eggs', 'Dairy and eggs', 'count', 3 * portions, meal); return; }
  const section: Section = key === 'to' || key === 'te' ? 'Pantry' : key === 'pa' ? 'Dairy and eggs' : 'Meat and fish';
  if (key === 'mu') { list.add('p:mu', 'Mussels in the shell', section, 'g', proteinG * portions * 3, meal, { note: 'about 3× the weight out of the shell' }); return; }
  list.add(`p:${key ?? name.toLowerCase()}`, name, section, 'g', proteinG * portions, meal);
}

const FAT_SECTION = (fat: string): Section => (/butter(?! )|ghee|cheese|feta|parmesan|mozzarella|ricotta|gruy|manchego|cotija|queso|cheddar|kibbeh/i.test(fat) && !/peanut/i.test(fat) ? 'Dairy and eggs' : /avocado$/i.test(fat) ? 'Produce' : 'Pantry');

/* ---------- formatting ---------- */

const FRAC_OUT: [number, string][] = [[0.25, '¼'], [0.5, '½'], [0.75, '¾']];
function frac(n: number) {
  const w = Math.floor(n), r = n - w;
  const f = FRAC_OUT.find(([v]) => Math.abs(v - r) < 0.01)?.[1] ?? '';
  return w ? `${w}${f}` : f || '0';
}
const upTo = (n: number, step: number) => Math.ceil(n / step - 1e-9) * step;
const plural = (n: number, w: string) => (n === 1 ? w : w.endsWith('ch') ? `${w}es` : w === 'leaf' ? 'leaves' : `${w}s`);

function volume(tsp: number) {
  if (tsp >= 24) return `${frac(upTo(tsp / 48, 0.25))} cup${tsp > 48 ? 's' : ''}`;
  if (tsp >= 3) return `${frac(upTo(tsp / 3, 0.5))} tbsp`;
  return `${frac(upTo(tsp, 0.5))} tsp`;
}
function weight(g: number) {
  if (g >= 1000) return `${(upTo(g, 100) / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })} kg`;
  return `${upTo(g, g >= 200 ? 50 : 25)} g`;
}

function amountOf(a: Acc): string {
  const m = { ...a.amt };
  if (a.unitG && m.g) { m.count = (m.count ?? 0) + m.g / a.unitG; delete m.g; }
  const out: string[] = [];
  if (m.count) {
    if (a.key === 'scallion') { const b = Math.ceil(m.count / 6); out.push(`${b} ${plural(b, 'bunch')}`); }
    else if (a.key === 'eggs') { const n = Math.ceil(m.count); out.push(n >= 12 ? `${n} (${frac(upTo(n / 12, 0.5))} dozen)` : `${n}`); }
    else { const n = Math.max(1, Math.ceil(m.count - 0.05)); out.push(a.unit ? `${n} ${plural(n, a.unit)}` : `${n}`); }
  }
  if (m.head) { const n = Math.ceil(m.head - 0.05); out.push(`${n} ${plural(n, 'head')}`); }
  if (m.bunch) { const n = Math.max(1, Math.ceil(m.bunch - 0.05)); out.push(`${n} ${plural(n, 'bunch')}`); }
  if (m.clove) { const n = Math.ceil(m.clove); out.push(n >= 8 ? `${n} cloves (${Math.ceil(n / 10)} ${plural(Math.ceil(n / 10), 'head')})` : `${n} ${plural(n, 'clove')}`); }
  if (m.inch) out.push(`a ${Math.ceil(m.inch * 2.5)} cm piece`);
  if (m.can) { const n = Math.ceil(m.can - 0.05); out.push(`${n} ${plural(n, 'can')}`); }
  if (m.jar) { const n = Math.ceil(m.jar - 0.05); out.push(`${n} ${plural(n, 'jar')}`); }
  if (m.g) out.push(weight(m.g) + (a.note === 'dry' ? ' dry' : ''));
  if (m.tsp) {
    if (/coconut milk/.test(a.key)) { const n = Math.ceil(m.tsp / 84 - 0.05); out.push(`${n} ${plural(n, 'can')} (${volume(m.tsp)})`); }
    else out.push(volume(m.tsp));
  }
  return out.join(' + ');
}

/* ---------- the list ---------- */

/** The shopping list for these meals, cooked `portions` portions each. */
export function groceryFor(ids: string[], o: GroceryOptions): GroceryItem[] {
  const list = new List();
  ids.forEach((id, i) => {
    const portions = o.per?.[id] ?? o.portions;
    const f = portions / 2;
    const meal = mealFor(id);
    const r = recipeFor(id, 2); // sauce amounts as written (for two); scaled here
    if (!meal || !r) return;
    const n = i + 1;
    addProtein(list, id, meal.protein, portions, o.proteinG, n);
    addCarb(list, meal.carb, portions, o.carbG, n);
    if (meal.fat && /^avocado$/i.test(meal.fat)) list.add('avocado', 'Avocados', 'Produce', 'count', 0.3 * portions, n, { unitG: 150 });
    else if (meal.fat) list.add(`fat:${meal.fat.toLowerCase()}`, meal.fat, FAT_SECTION(meal.fat), null, 0, n);
    for (const v of r.ingredients.find((g) => g.label === 'Vegetables')?.items ?? []) addVeg(list, v, portions, n);
    for (const line of r.ingredients.find((g) => g.label === 'Sauce and seasoning')?.items ?? []) {
      for (const piece of piecesOf(line)) addSauceItem(list, piece, f, n);
    }
    const stock = /about (\S+) cups? of stock/.exec(r.steps.map((s) => s.text).join(' '));
    if (stock) list.add('stock or broth', 'Stock or broth', 'Pantry', 'tsp', num(stock[1]) * 48 * f, n);
  });
  const order = (s: Section) => SECTIONS.indexOf(s);
  return [...list.items.values()]
    .map((a) => ({ key: a.key, name: a.name, section: a.section, amount: amountOf(a) || (a.key.startsWith('fat:') ? `${[...a.meals].reduce((n, m) => n + (o.per?.[ids[m - 1]] ?? o.portions), 0)} portions` : ''), meals: [...a.meals].sort() }))
    .sort((a, b) => order(a.section) - order(b.section) || a.name.localeCompare(b.name));
}

