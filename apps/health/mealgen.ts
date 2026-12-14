/**
 * Generated meal ideas: each cuisine lists dish formats (each with its own carb
 * to weigh), proteins, flavours (a sauce or seasoning that names the dish) and
 * a vegetable pool. One protein + one format + one flavour, with three or four
 * vegetables, makes an idea such as "Gochujang chicken rice bowl". The parts
 * stay within one cuisine, so combinations make sense, and there are a few
 * thousand of them. An idea's id names its parts (`g.<cuisine>.<format>.
 * <protein>.<flavour>.<veg seed>`), so the same idea can be rebuilt from a
 * saved id and favourites and hidden ideas keep working.
 */
import type { Meal } from './mealdata';

interface Part { k: string; name: string; group: string; weigh: string }
interface Format { k: string; title: string; carb: string; carbGroup: string } // title uses {f} flavour and {p} protein
interface Flavour { k: string; adj: string; desc: string }
interface Cuisine { k: string; label: string; formats: Format[]; proteins: Part[]; flavours: Flavour[]; veg: string[] }

const P = {
  chicken: { k: 'ch', name: 'chicken', group: 'chicken', weigh: 'Chicken breast or skinless thigh' },
  shrimp: { k: 'sh', name: 'shrimp', group: 'seafood', weigh: 'Shrimp' },
  salmon: { k: 'sa', name: 'salmon', group: 'fish', weigh: 'Salmon fillet' },
  cod: { k: 'co', name: 'cod', group: 'fish', weigh: 'Cod or other white fish' },
  tuna: { k: 'tu', name: 'tuna', group: 'fish', weigh: 'Tuna steak or canned tuna' },
  steak: { k: 'st', name: 'steak', group: 'beef', weigh: 'Lean steak (sirloin, flank)' },
  beef: { k: 'be', name: 'beef', group: 'beef', weigh: 'Lean ground beef' },
  turkey: { k: 'tk', name: 'turkey', group: 'turkey', weigh: 'Lean ground turkey' },
  pork: { k: 'po', name: 'pork', group: 'pork', weigh: 'Pork tenderloin or lean ground pork' },
  tofu: { k: 'to', name: 'tofu', group: 'veggie', weigh: 'Firm tofu' },
  eggs: { k: 'eg', name: 'egg', group: 'egg', weigh: 'Eggs and egg whites' },
} satisfies Record<string, Part>;

const f = (k: string, adj: string, desc: string): Flavour => ({ k, adj, desc });
const F = (k: string, title: string, carb: string, carbGroup: string): Format => ({ k, title, carb, carbGroup });

const CUISINES: Cuisine[] = [
  {
    k: 'mx', label: 'Mexican',
    formats: [
      F('ta', '{f} {p} tacos', 'Mini corn or flour tortillas', 'tortilla'),
      F('bb', '{f} {p} burrito bowl', 'Cilantro-lime rice', 'rice'),
      F('qu', '{f} {p} quesadilla', 'Tortilla (a little light cheese)', 'tortilla'),
      F('en', '{f} {p} enchilada bake', 'Corn tortillas', 'tortilla'),
      F('to', '{f} {p} tostadas', 'Baked tostada shells', 'tortilla'),
      F('sk', '{f} {p} and sweet potato skillet', 'Sweet potato', 'potato'),
    ],
    proteins: [P.shrimp, P.chicken, P.steak, P.turkey, P.cod, P.pork],
    flavours: [
      f('cl', 'Chipotle-lime', 'Chipotle-yogurt crema, lime'), f('fa', 'Fajita-spiced', 'Fajita spices, salsa'),
      f('sv', 'Salsa verde', 'Tomatillo salsa verde, cilantro'), f('ad', 'Adobo', 'Adobo spices, a squeeze of orange'),
      f('ap', 'Al pastor-style', 'Achiote, a little grilled pineapple'), f('av', 'Avocado-lime', 'Avocado-yogurt sauce, lime, chili'),
    ],
    veg: ['Peppers and onions', 'Shredded cabbage', 'Pico de gallo', 'Romaine', 'Radish', 'Jalapeño', 'Zucchini', 'Cherry tomatoes', 'Red onion', 'Cauliflower rice'],
  },
  {
    k: 'kr', label: 'Korean',
    formats: [
      F('rb', '{f} {p} rice bowl', 'Rice', 'rice'),
      F('lw', '{f} {p} lettuce wraps with rice', 'Rice on the side', 'rice'),
      F('jc', '{f} {p} japchae', 'Sweet potato glass noodles', 'noodles'),
      F('fr', '{f} {p} kimchi fried rice', 'Day-old rice', 'rice'),
      F('ns', '{f} {p} cold noodle bowl', 'Buckwheat or somen noodles', 'noodles'),
    ],
    proteins: [P.chicken, P.beef, P.pork, P.tofu, P.shrimp],
    flavours: [
      f('go', 'Gochujang', 'Gochujang glaze (thin, light)'), f('bu', 'Bulgogi-style', 'Soy, garlic, pear or apple, sesame'),
      f('gs', 'Garlic-soy', 'Soy, garlic, ginger, scallions'), f('ss', 'Spicy sesame', 'Gochugaru, a few drops of sesame oil, sesame seeds'),
    ],
    veg: ['Kimchi', 'Cucumber', 'Spinach', 'Bean sprouts', 'Carrot', 'Zucchini', 'Mushrooms', 'Scallions', 'Lettuce cups', 'Radish'],
  },
  {
    k: 'jp', label: 'Japanese',
    formats: [
      F('do', '{f} {p} donburi', 'Rice', 'rice'),
      F('so', '{f} {p} soba bowl', 'Soba noodles', 'noodles'),
      F('ud', '{f} {p} udon stir-fry', 'Udon noodles', 'noodles'),
      F('su', '{f} {p} sushi bowl', 'Sushi rice', 'rice'),
      F('ra', '{f} {p} ramen', 'Ramen noodles (no flavour packet)', 'noodles'),
    ],
    proteins: [P.salmon, P.chicken, P.tuna, P.shrimp, P.tofu, P.beef],
    flavours: [
      f('te', 'Teriyaki', 'Light teriyaki, sesame seeds'), f('mi', 'Miso-ginger', 'White miso, ginger, rice vinegar'),
      f('po', 'Ponzu', 'Ponzu, scallions, chili'), f('sg', 'Sesame-ginger', 'Soy, ginger, sesame seeds'), f('ka', 'Katsu-style', 'Panko crust (air-fried), light katsu sauce'),
    ],
    veg: ['Edamame', 'Cucumber', 'Bok choy', 'Broccoli', 'Carrot', 'Seaweed', 'Mushrooms', 'Snap peas', 'Pickled ginger', 'Spinach', 'Scallions'],
  },
  {
    k: 'th', label: 'Thai',
    formats: [
      F('cu', '{f} {p} with jasmine rice', 'Jasmine rice', 'rice'),
      F('nd', '{f} {p} noodle stir-fry', 'Rice noodles', 'noodles'),
      F('ba', '{f} {p} stir-fry', 'Jasmine rice', 'rice'),
      F('ns', '{f} {p} noodle salad', 'Rice vermicelli', 'noodles'),
      F('lc', '{f} {p} larb lettuce cups with sticky rice', 'Sticky rice', 'rice'),
    ],
    proteins: [P.chicken, P.shrimp, P.pork, P.tofu, P.beef, P.cod],
    flavours: [
      f('rc', 'Red curry', 'Red curry paste, light coconut milk, lime'), f('gc', 'Green curry', 'Green curry paste, light coconut milk, basil'),
      f('pl', 'Peanut-lime', 'Light peanut-lime sauce (powdered peanut butter works)'), f('lg', 'Lemongrass-chili', 'Lemongrass, chili, fish sauce, lime'),
      f('bg', 'Basil-garlic', 'Thai basil, garlic, chili, fish sauce'),
    ],
    veg: ['Green beans', 'Peppers', 'Bean sprouts', 'Cabbage', 'Carrot', 'Cucumber', 'Snap peas', 'Bamboo shoots', 'Thai basil and cilantro', 'Spinach'],
  },
  {
    k: 'vn', label: 'Vietnamese',
    formats: [
      F('bv', '{f} {p} vermicelli bowl', 'Rice vermicelli', 'noodles'),
      F('bm', '{f} {p} banh mi', 'Small baguette', 'bread'),
      F('rp', '{f} {p} fresh spring rolls', 'Rice paper wrappers + vermicelli', 'noodles'),
      F('ph', '{f} {p} pho-style noodle soup', 'Rice noodles', 'noodles'),
      F('cb', '{f} {p} rice plate', 'Jasmine or broken rice', 'rice'),
    ],
    proteins: [P.pork, P.chicken, P.shrimp, P.beef, P.tofu],
    flavours: [
      f('lg', 'Lemongrass', 'Lemongrass, garlic, fish sauce'), f('nc', 'Nuoc cham', 'Nuoc cham (lime, chili, fish sauce)'),
      f('cg', 'Caramel-ginger', 'Ginger, a little caramelised sugar, black pepper'), f('fs', 'Five-spice', 'Five-spice, garlic, soy'),
    ],
    veg: ['Pickled carrot and daikon', 'Cucumber', 'Lettuce', 'Mint, basil, cilantro', 'Bean sprouts', 'Jalapeño', 'Bok choy', 'Scallions'],
  },
  {
    k: 'cn', label: 'Chinese',
    formats: [
      F('sf', '{f} {p} stir-fry with rice', 'Rice', 'rice'),
      F('lm', '{f} {p} lo mein', 'Egg noodles', 'noodles'),
      F('fr', '{f} {p} fried rice', 'Day-old rice', 'rice'),
      F('lc', '{f} {p} lettuce cups', 'Rice on the side', 'rice'),
      F('dn', '{f} {p} noodles', 'Wheat noodles', 'noodles'),
    ],
    proteins: [P.chicken, P.beef, P.shrimp, P.pork, P.tofu],
    flavours: [
      f('gg', 'Garlic-ginger', 'Garlic, ginger, soy, scallions'), f('bb', 'Black bean', 'Black bean sauce (small), garlic'),
      f('kp', 'Kung pao-style', 'Dried chili, Sichuan pepper, a few peanuts'), f('ss', 'Sweet and sour', 'Light sweet-and-sour (pineapple, vinegar, tomato)'),
      f('or', 'Orange', 'Orange zest and juice, soy, chili'), f('ma', 'Mapo-style', 'Doubanjiang, Sichuan pepper'),
    ],
    veg: ['Broccoli', 'Bok choy', 'Peppers', 'Snap peas', 'Mushrooms', 'Cabbage', 'Carrot', 'Water chestnuts', 'Bean sprouts', 'Celery', 'Scallions'],
  },
  {
    k: 'in', label: 'Indian',
    formats: [
      F('cu', '{f} {p} with basmati', 'Basmati rice', 'rice'),
      F('nw', '{f} {p} naan wrap', 'Naan or chapati', 'bread'),
      F('sk', '{f} {p} skewers with chapati', 'Chapati', 'bread'),
      F('bi', '{f} {p} biryani-style rice', 'Basmati rice', 'rice'),
      F('ch', '{f} {p} and chickpea bowl', 'Chickpeas', 'legume'),
    ],
    proteins: [P.chicken, P.shrimp, P.cod, P.turkey, { k: 'pa', name: 'paneer', group: 'veggie', weigh: 'Light paneer' }],
    flavours: [
      f('tm', 'Tikka masala', 'Tomato-yogurt masala sauce'), f('ta', 'Tandoori', 'Tandoori yogurt marinade, mint raita'),
      f('ko', 'Korma-style', 'Yogurt-based mild korma'), f('vi', 'Vindaloo-spiced', 'Vindaloo spices, vinegar, chili'),
      f('sa', 'Saag', 'Spiced spinach sauce'), f('gm', 'Garam masala-lemon', 'Garam masala, lemon, cilantro'),
    ],
    veg: ['Spinach', 'Cauliflower', 'Onions', 'Peppers', 'Tomatoes', 'Cucumber-onion salad', 'Green beans', 'Peas', 'Eggplant'],
  },
  {
    k: 'gr', label: 'Greek',
    formats: [
      F('pi', '{f} {p} pita', 'Pita bread', 'bread'),
      F('oz', '{f} {p} orzo salad', 'Orzo', 'pasta'),
      F('gb', '{f} {p} couscous bowl', 'Couscous', 'grain'),
      F('sp', 'Sheet-pan {f} {p} with potatoes', 'Baby potatoes', 'potato'),
      F('fb', '{f} {p} flatbread', 'Flatbread', 'bread'),
    ],
    proteins: [P.chicken, P.pork, P.shrimp, P.salmon, P.cod, { k: 'tm', name: 'turkey meatball', group: 'turkey', weigh: 'Turkey meatballs' }],
    flavours: [
      f('lo', 'Lemon-oregano', 'Lemon, oregano, garlic; tzatziki'), f('so', 'Souvlaki', 'Souvlaki marinade, tzatziki'),
      f('fe', 'Spinach-feta', 'A little feta, dill, lemon'), f('gh', 'Garlic-herb', 'Garlic, parsley, lemon, yogurt sauce'),
    ],
    veg: ['Cucumber', 'Tomatoes', 'Red onion', 'Romaine', 'Peppers', 'Zucchini', 'Spinach', 'Olives (a few)', 'Artichokes', 'Eggplant'],
  },
  {
    k: 'lv', label: 'Middle Eastern',
    formats: [
      F('sw', '{f} {p} wrap', 'Flatbread or lavash', 'bread'),
      F('kp', '{f} {p} kebab plate', 'Rice', 'rice'),
      F('fa', '{f} {p} fattoush', 'Baked pita chips', 'bread'),
      F('mj', '{f} {p} with mujadara', 'Lentils and rice', 'legume'),
      F('bu', '{f} {p} bulgur bowl', 'Bulgur', 'grain'),
    ],
    proteins: [P.chicken, P.beef, P.shrimp, P.cod, P.turkey],
    flavours: [
      f('sh', 'Shawarma', 'Shawarma spices, garlic yogurt'), f('sl', 'Sumac-lemon', 'Sumac, lemon, parsley'),
      f('za', "Za'atar", "Za'atar, lemon, yogurt"), f('ha', 'Harissa', 'Harissa-yogurt sauce'), f('ba', 'Baharat', 'Baharat spices, tahini drizzle (small)'),
    ],
    veg: ['Cucumber', 'Tomatoes', 'Parsley', 'Pickled turnips', 'Lettuce', 'Red onion', 'Radish', 'Roasted cauliflower', 'Peppers'],
  },
  {
    k: 'it', label: 'Italian',
    formats: [
      F('pa', '{f} {p} pasta', 'Pasta', 'pasta'),
      F('ri', '{f} {p} risotto', 'Arborio rice', 'rice'),
      F('gn', 'Sheet-pan {f} gnocchi with {p}', 'Gnocchi', 'potato'),
      F('pz', '{f} {p} tortilla pizza', 'Tortilla or naan base', 'bread'),
      F('po', '{f} {p} with soft polenta', 'Polenta', 'grain'),
    ],
    proteins: [P.chicken, P.shrimp, P.turkey, P.beef, P.salmon, P.cod],
    flavours: [
      f('mb', 'Marinara-basil', 'Marinara, basil, a little parmesan'), f('lg', 'Lemon-garlic', 'Lemon, garlic, chili, parsley'),
      f('pe', 'Pesto', 'Light pesto, thinned with pasta water'), f('ar', 'Arrabbiata', 'Spicy tomato sauce'),
      f('pu', 'Puttanesca', 'Tomato, capers, olives (few), anchovy optional'), f('ct', 'Creamy tomato', 'Tomato sauce with a spoon of light cream cheese'),
    ],
    veg: ['Spinach', 'Cherry tomatoes', 'Zucchini', 'Mushrooms', 'Broccoli', 'Asparagus', 'Peppers', 'Arugula', 'Eggplant', 'Kale'],
  },
  {
    k: 'us', label: 'American',
    formats: [
      F('bb', '{f} {p} burger bowl', 'Potato wedges', 'potato'),
      F('sj', '{f} {p} sloppy joes', 'Burger buns', 'bread'),
      F('lp', '{f} {p} loaded baked potato', 'Baked potato', 'potato'),
      F('ma', '{f} {p} mac', 'Macaroni', 'pasta'),
      F('sp', 'Sheet-pan {f} {p} with sweet potatoes', 'Sweet potatoes', 'potato'),
      F('wr', '{f} {p} wrap', 'Large tortilla wrap', 'tortilla'),
    ],
    proteins: [P.chicken, P.turkey, P.beef, P.shrimp, P.pork],
    flavours: [
      f('bq', 'BBQ', 'BBQ sauce (light), smoked paprika'), f('bf', 'Buffalo', 'Buffalo hot sauce, light ranch or yogurt dip'),
      f('cj', 'Cajun', 'Cajun spices, lemon'), f('hm', 'Honey-mustard', 'Mustard with a little honey'),
      f('rh', 'Ranch-herb', 'Yogurt ranch, dill, chives'), f('nh', 'Nashville hot', 'Cayenne, paprika, pickles'),
    ],
    veg: ['Lettuce', 'Tomato', 'Pickles', 'Red onion', 'Coleslaw (yogurt dressing)', 'Broccoli', 'Side salad', 'Celery and carrot', 'Green beans', 'Brussels sprouts'],
  },
  {
    k: 'cb', label: 'Caribbean and Latin',
    formats: [
      F('rb', '{f} {p} with rice and beans', 'Rice and black beans', 'rice'),
      F('pl', '{f} {p} with baked plantains', 'Plantain', 'potato'),
      F('ar', '{f} {p} arepas', 'Arepas', 'grain'),
      F('bw', '{f} {p} bowl', 'Coconut-lime rice (light)', 'rice'),
      F('ta', '{f} {p} tacos', 'Mini tortillas', 'tortilla'),
    ],
    proteins: [P.chicken, P.shrimp, P.pork, P.cod, P.steak],
    flavours: [
      f('je', 'Jerk', 'Jerk seasoning, lime'), f('mo', 'Mojo', 'Mojo (citrus, garlic, cumin)'),
      f('ch', 'Chimichurri', 'Chimichurri (herbs, garlic, vinegar; little oil)'), f('ml', 'Mango-lime', 'Mango salsa, lime, chili'),
      f('so', 'Sofrito', 'Sofrito, oregano'),
    ],
    veg: ['Peppers', 'Red onion', 'Cabbage slaw', 'Tomatoes', 'Mango salsa', 'Avocado (small)', 'Lettuce', 'Cucumber', 'Pickled onions'],
  },
  {
    k: 'bf', label: 'Breakfast for dinner',
    formats: [
      F('om', '{f} {p} omelette with toast', 'Toast', 'bread'),
      F('bw', '{f} {p} breakfast burrito', 'Tortilla', 'tortilla'),
      F('ha', '{f} {p} potato hash', 'Diced potatoes', 'potato'),
      F('fr', '{f} {p} frittata with sourdough', 'Sourdough', 'bread'),
      F('bb', '{f} {p} breakfast bowl', 'Roasted potatoes or rice', 'potato'),
    ],
    proteins: [
      P.eggs, { k: 'ts', name: 'turkey sausage', group: 'turkey', weigh: 'Turkey sausage + eggs' },
      { k: 'ss', name: 'smoked salmon', group: 'fish', weigh: 'Smoked salmon + eggs' }, { k: 'ch', name: 'chicken', group: 'chicken', weigh: 'Chicken + egg whites' },
    ],
    flavours: [
      f('sw', 'Southwest', 'Salsa, cumin, hot sauce'), f('me', 'Mediterranean', 'Tomato, oregano, a little feta'),
      f('hb', 'Herb', 'Chives, dill, black pepper'), f('ev', 'Everything-bagel', 'Everything seasoning, light cream cheese'),
    ],
    veg: ['Spinach', 'Peppers', 'Onions', 'Mushrooms', 'Tomatoes', 'Asparagus', 'Zucchini', 'Kale'],
  },
  {
    k: 'sl', label: 'Big salads',
    formats: [
      F('fa', '{f} {p} farro salad', 'Farro', 'grain'),
      F('qu', '{f} {p} quinoa salad', 'Quinoa', 'grain'),
      F('po', '{f} {p} potato salad bowl', 'Baby potatoes', 'potato'),
      F('cr', '{f} {p} salad with croutons', 'Croutons or toasted bread', 'bread'),
      F('nd', '{f} {p} noodle salad', 'Soba or rice noodles', 'noodles'),
    ],
    proteins: [P.chicken, P.salmon, P.shrimp, P.steak, P.tuna, P.turkey],
    flavours: [
      f('cs', 'Caesar', 'Yogurt Caesar dressing, a little parmesan'), f('as', 'Asian sesame', 'Soy-sesame-rice vinegar dressing'),
      f('sw', 'Southwest', 'Salsa-lime dressing, cumin'), f('gd', 'Green goddess', 'Herb-yogurt dressing'), f('bv', 'Balsamic', 'Balsamic vinaigrette (light)'),
    ],
    veg: ['Romaine', 'Mixed greens', 'Cucumber', 'Cherry tomatoes', 'Red onion', 'Peppers', 'Carrot', 'Radish', 'Kale', 'Cabbage', 'Snap peas'],
  },
];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Rebuilds a generated idea from its id, or null if the id is not a generated one (or its parts no longer exist). */
export function generated(id: string): Meal | null {
  const [g, ck, fk, pk, flk, seedS] = id.split('.');
  if (g !== 'g') return null;
  const c = CUISINES.find((x) => x.k === ck);
  const fm = c?.formats.find((x) => x.k === fk);
  const p = c?.proteins.find((x) => x.k === pk);
  const fl = c?.flavours.find((x) => x.k === flk);
  if (!c || !fm || !p || !fl) return null;
  const r = rng(Number(seedS) || 1);
  const pool = c.veg.slice();
  const veg: string[] = [];
  const count = 3 + Math.floor(r() * 2);
  while (veg.length < count && pool.length) veg.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return {
    id,
    name: cap(fm.title.replace('{f}', fl.adj).replace('{p}', p.name).replace(/^Sheet-pan ([A-Z])/, (_, ch: string) => `Sheet-pan ${ch.toLowerCase()}`)),
    protein: p.weigh,
    carb: fm.carb,
    veg: veg.map((v, i) => (i && !v.startsWith('Thai') ? v.charAt(0).toLowerCase() + v.slice(1) : v)).join(', '),
    extra: fl.desc,
    group: p.group,
    carbGroup: fm.carbGroup,
    cuisine: c.label,
  };
}

/** A random generated idea's id. */
export function randomGeneratedId(excludeCuisines: Set<string> = new Set()): string {
  const any = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
  const c = CUISINES.filter((x) => !excludeCuisines.has(x.label));
  const cu = any(c.length ? c : CUISINES);
  return ['g', cu.k, any(cu.formats).k, any(cu.proteins).k, any(cu.flavours).k, 1 + Math.floor(Math.random() * 9999)].join('.');
}

/** How many different dishes the generator can make (not counting vegetable variations). */
export const GENERATED_COUNT = CUISINES.reduce((n, c) => n + c.formats.length * c.proteins.length * c.flavours.length, 0);
