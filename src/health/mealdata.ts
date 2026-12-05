/**
 * Meal ideas for a portioned diet plan: each meal has one protein and one carb
 * to weigh (the plan sets the amounts), vegetables as free as the plan allows,
 * and a light sauce or flavour. Every week the Meals tab deals five ideas with
 * different proteins and carbs, avoiding ideas shown in the last few weeks and
 * any marked "Not for us". The list is written into the app (no server, no
 * key); nothing here gives nutrition numbers, since the plan decides amounts.
 */
import { localDate } from './data';
import { generated } from './mealgen';
import { CUISINE_KEYS, mixed, randomMixId, randomMixIdIn } from './mealmix';

export interface Meal {
  id: string;
  name: string;
  protein: string; // what to weigh for protein
  carb: string; // what to weigh for carbs
  veg: string; // free vegetables
  extra: string; // sauce or flavour, keep light
  fat?: string; // fat source (combined ideas only)
  group: string; // protein family, for variety
  carbGroup: string; // carb family, for variety
  cuisine?: string; // generated and combined ideas only
}

const m = (id: string, name: string, group: string, protein: string, carbGroup: string, carb: string, veg: string, extra: string): Meal =>
  ({ id, name, group, protein, carbGroup, carb, veg, extra });

export const MEALS: Meal[] = [
  // tortillas, wraps, pitas
  m('shrimp-tacos', 'Shrimp tacos with avocado sauce', 'seafood', 'Shrimp', 'tortilla', 'Mini corn or flour tortillas', 'Shredded cabbage, pico de gallo, lime', 'Avocado-yogurt sauce, chili, cilantro'),
  m('fish-tacos', 'Baja fish tacos', 'fish', 'White fish (cod, tilapia)', 'tortilla', 'Mini tortillas', 'Red cabbage slaw, radish, jalapeño', 'Lime-yogurt crema, chipotle'),
  m('chicken-fajitas', 'Sheet-pan chicken fajitas', 'chicken', 'Chicken breast strips', 'tortilla', 'Tortillas', 'Peppers and onions (roasted), lettuce', 'Fajita spices, salsa, a spoon of Greek yogurt'),
  m('steak-tacos', 'Carne asada tacos', 'beef', 'Flank or sirloin steak', 'tortilla', 'Mini corn tortillas', 'Onion, cilantro, radish, cabbage', 'Lime, salsa verde'),
  m('turkey-lettuce-tacos', 'Turkey taco bowl with tortilla chips', 'turkey', 'Lean ground turkey', 'tortilla', 'Baked tortilla chips (weighed)', 'Romaine, tomato, salsa, peppers', 'Taco spices, hot sauce, yogurt "sour cream"'),
  m('chicken-shawarma-pita', 'Chicken shawarma pita', 'chicken', 'Chicken thigh or breast', 'bread', 'Pita bread', 'Cucumber, tomato, red onion, lettuce, pickles', 'Garlic yogurt sauce, shawarma spices'),
  m('greek-souvlaki-wrap', 'Pork souvlaki wrap', 'pork', 'Pork tenderloin', 'bread', 'Flatbread or wrap', 'Tomato, cucumber, onion, lettuce', 'Tzatziki, oregano, lemon'),
  m('buffalo-chicken-wrap', 'Buffalo chicken wrap', 'chicken', 'Chicken breast', 'bread', 'Large tortilla wrap', 'Celery, carrot, romaine', 'Buffalo hot sauce, light ranch or yogurt dip'),
  m('falafel-wrap', 'Baked falafel wrap', 'veggie', 'Chickpea falafel (baked) or tofu', 'bread', 'Wrap or pita', 'Lettuce, tomato, cucumber, pickled onion', 'Tahini-lemon drizzle (small), hot sauce'),
  m('tuna-quesadilla', 'Tuna melt quesadilla', 'fish', 'Canned tuna + a little light cheese', 'tortilla', 'Tortilla', 'Spinach, tomato, side salad', 'Mustard, pickles, chili flakes'),
  m('breakfast-burrito', 'Egg and turkey breakfast burrito', 'egg', 'Eggs / egg whites + turkey bacon', 'tortilla', 'Tortilla', 'Peppers, spinach, onion, salsa', 'Hot sauce, salsa'),

  // burgers and sandwiches, done differently
  m('burger-salad', 'Burger salad bowl', 'beef', 'Lean beef patty', 'potato', 'Potato wedges (oven or air fryer)', 'Lettuce, tomato, pickles, red onion', 'Light burger sauce (yogurt, mustard, pickle)'),
  m('turkey-burger-lettuce', 'Turkey burgers in lettuce, sweet potato fries', 'turkey', 'Turkey patty', 'potato', 'Sweet potato fries', 'Butter lettuce "buns", tomato, onion', 'Mustard, sriracha mayo (light)'),
  m('salmon-burger', 'Salmon burger on a bun', 'fish', 'Salmon patty', 'bread', 'Burger bun (or half bun)', 'Arugula, cucumber, red onion', 'Dill-yogurt sauce, lemon'),
  m('chicken-philly', 'Chicken Philly bowl or sub', 'chicken', 'Thin-sliced chicken', 'bread', 'Sub roll (or rice)', 'Peppers, onions, mushrooms', 'A slice of light provolone, hot peppers'),
  m('tuna-nicoise', 'Tuna niçoise salad', 'fish', 'Tuna steak or canned tuna + egg', 'potato', 'Baby potatoes', 'Green beans, tomatoes, lettuce, olives (a few)', 'Mustard-lemon vinaigrette'),

  // Asian-inspired
  m('poke-bowl', 'Salmon poke bowl', 'fish', 'Salmon or tuna (sushi grade) or cooked shrimp', 'rice', 'Sushi rice', 'Cucumber, edamame, carrot, seaweed, radish', 'Soy-ginger dressing, sesame, sriracha'),
  m('sushi-bake', 'Deconstructed sushi bowl', 'seafood', 'Imitation crab or shrimp', 'rice', 'Rice', 'Cucumber, avocado (small), nori, pickled ginger', 'Soy sauce, light sriracha mayo'),
  m('korean-beef', 'Korean beef bowl', 'beef', 'Lean ground beef', 'rice', 'Rice', 'Kimchi, cucumber, spinach, bean sprouts', 'Garlic-ginger-soy, gochujang'),
  m('bibimbap', 'Chicken bibimbap', 'chicken', 'Chicken + a fried egg', 'rice', 'Rice', 'Spinach, carrot, zucchini, mushrooms, sprouts', 'Gochujang sauce, sesame oil (few drops)'),
  m('teriyaki-salmon', 'Teriyaki salmon with noodles', 'fish', 'Salmon fillet', 'noodles', 'Soba or rice noodles', 'Bok choy, broccoli, snap peas', 'Light teriyaki, sesame seeds, scallions'),
  m('pad-thai', 'Shrimp pad thai (lighter)', 'seafood', 'Shrimp + egg', 'noodles', 'Rice noodles', 'Bean sprouts, cabbage, carrot, scallions', 'Tamarind-lime sauce, chili, a few crushed peanuts'),
  m('chicken-stirfry-noodles', 'Chicken lo mein', 'chicken', 'Chicken breast', 'noodles', 'Egg or lo mein noodles', 'Cabbage, peppers, carrot, mushrooms, bok choy', 'Soy, oyster sauce, garlic, ginger'),
  m('lettuce-wraps', 'Chicken lettuce wraps with rice', 'chicken', 'Ground chicken', 'rice', 'Rice on the side', 'Lettuce cups, water chestnuts, carrot, scallions', 'Hoisin-soy-lime (light), chili'),
  m('thai-basil', 'Thai basil pork (pad kra pao)', 'pork', 'Lean ground pork or chicken', 'rice', 'Jasmine rice', 'Green beans, peppers, onion, basil', 'Fish sauce, soy, chili, fried egg optional'),
  m('ramen-bowl', 'Chicken ramen bowl', 'chicken', 'Shredded chicken + soft egg', 'noodles', 'Ramen noodles (fresh or dried, no flavour packet)', 'Spinach, mushrooms, corn, scallions, bok choy', 'Miso or soy broth, chili oil drop'),
  m('pho', 'Beef pho', 'beef', 'Thin-sliced lean beef', 'noodles', 'Rice noodles', 'Bean sprouts, basil, lime, onion, jalapeño', 'Pho broth, hoisin (small), sriracha'),
  m('tofu-katsu', 'Air-fryer chicken or tofu katsu curry', 'chicken', 'Chicken breast or firm tofu (panko, air-fried)', 'rice', 'Rice', 'Cabbage salad, carrots, onion in the curry', 'Japanese curry (light roux), pickles'),
  m('fried-rice', 'Shrimp fried rice', 'seafood', 'Shrimp + eggs', 'rice', 'Day-old rice', 'Peas, carrot, scallions, cabbage, bean sprouts', 'Soy, garlic, a little sesame oil'),
  m('banh-mi-bowl', 'Banh mi bowl', 'pork', 'Lemongrass pork or chicken', 'rice', 'Rice or a small baguette', 'Pickled carrot and daikon, cucumber, cilantro, jalapeño', 'Sriracha-yogurt, lime'),
  m('dumpling-soup', 'Dumpling and greens soup', 'pork', 'Pork or chicken dumplings', 'dumpling', 'Dumplings (count = carbs)', 'Bok choy, spinach, mushrooms, scallions', 'Ginger-soy broth, chili crisp (small)'),

  // Indian / Middle Eastern
  m('tikka-masala', 'Chicken tikka masala (lighter)', 'chicken', 'Chicken breast', 'rice', 'Basmati rice or a small naan', 'Spinach, onions, peppers, cauliflower', 'Tomato-yogurt masala sauce'),
  m('tandoori-plate', 'Tandoori chicken plate', 'chicken', 'Chicken thighs (skinless)', 'bread', 'Naan or chapati', 'Cucumber-tomato-onion salad, roasted cauliflower', 'Mint raita, lemon'),
  m('chana-masala', 'Chana masala with paneer or chicken', 'veggie', 'Light paneer or chicken (chickpeas count as carb)', 'legume', 'Chickpeas', 'Spinach, tomatoes, onions', 'Garam masala, yogurt'),
  m('lamb-kofta', 'Kofta with couscous', 'beef', 'Lean beef or lamb kofta', 'grain', 'Couscous', 'Tomato-cucumber salad, grilled zucchini', 'Tahini-yogurt, sumac, parsley'),
  m('shakshuka', 'Shakshuka with bread', 'egg', 'Eggs (+ egg whites)', 'bread', 'Crusty bread or pita', 'Peppers, onions, tomatoes, spinach', 'Cumin, paprika, a little feta'),
  m('chicken-gyro-bowl', 'Chicken gyro bowl', 'chicken', 'Chicken thigh or breast', 'grain', 'Orzo or rice', 'Tomato, cucumber, red onion, lettuce, peppers', 'Tzatziki, oregano, lemon'),
  m('mujadara', 'Lentil mujadara with chicken', 'chicken', 'Grilled chicken', 'legume', 'Lentils and rice', 'Caramelised onion (light oil), cucumber salad', 'Yogurt, cumin, lemon'),

  // Italian / Mediterranean
  m('turkey-bolognese', 'Turkey bolognese', 'turkey', 'Lean ground turkey', 'pasta', 'Pasta', 'Zucchini, carrots, mushrooms in the sauce, side salad', 'Tomato sauce, basil, a little parmesan'),
  m('shrimp-scampi', 'Shrimp scampi pasta', 'seafood', 'Shrimp', 'pasta', 'Linguine', 'Spinach, cherry tomatoes, asparagus', 'Garlic, lemon, chili, a little butter or oil'),
  m('chicken-pesto-pasta', 'Chicken pesto pasta', 'chicken', 'Chicken breast', 'pasta', 'Penne or fusilli', 'Broccoli, cherry tomatoes, spinach', 'Light pesto (a spoon, thinned with pasta water)'),
  m('wrap-pizza', 'Tortilla or naan pizza', 'chicken', 'Chicken, turkey ham or light mozzarella', 'bread', 'Tortilla or naan base', 'Peppers, mushrooms, onion, arugula on top', 'Tomato sauce, oregano, chili flakes'),
  m('gnocchi-sheet-pan', 'Sheet-pan gnocchi with sausage', 'chicken', 'Chicken sausage', 'potato', 'Gnocchi', 'Peppers, zucchini, cherry tomatoes, red onion', 'Italian herbs, balsamic'),
  m('salmon-orzo', 'Lemon salmon with orzo', 'fish', 'Salmon', 'pasta', 'Orzo', 'Asparagus, spinach, peas', 'Lemon, dill, garlic'),
  m('chicken-parm', 'Air-fryer chicken parm', 'chicken', 'Chicken breast (panko crust)', 'pasta', 'Spaghetti', 'Big green salad, roasted broccoli', 'Marinara, a little mozzarella'),
  m('tuna-pasta-salad', 'Mediterranean tuna pasta salad', 'fish', 'Canned tuna', 'pasta', 'Pasta', 'Cucumber, tomato, peppers, red onion, olives (few)', 'Lemon-oregano dressing'),
  m('risotto', 'Mushroom risotto with chicken', 'chicken', 'Chicken breast', 'rice', 'Arborio rice', 'Mushrooms, spinach, peas', 'Stock, parmesan (small), thyme'),

  // potatoes, grains, bowls, comfort food
  m('cottage-pie', 'Lighter shepherd\'s pie', 'beef', 'Lean ground beef or turkey', 'potato', 'Mashed potato top', 'Carrots, peas, onions, celery; side greens', 'Stock-based gravy, Worcestershire'),
  m('loaded-potato', 'Loaded baked potato', 'chicken', 'Shredded BBQ chicken', 'potato', 'Baked potato', 'Broccoli, scallions, side salad', 'Greek yogurt, a little cheddar, BBQ sauce'),
  m('chili', 'Turkey chili', 'turkey', 'Lean ground turkey', 'legume', 'Kidney and black beans (+ corn bread optional)', 'Peppers, onions, tomatoes, zucchini', 'Chili spices, yogurt, cilantro'),
  m('burrito-bowl', 'Chicken burrito bowl', 'chicken', 'Chicken thigh or breast', 'rice', 'Cilantro-lime rice (+ black beans)', 'Romaine, peppers, onions, salsa, corn', 'Salsa, lime, hot sauce'),
  m('quinoa-bowl', 'Harissa chicken quinoa bowl', 'chicken', 'Chicken breast', 'grain', 'Quinoa', 'Roasted peppers, cucumber, arugula, red onion', 'Harissa-yogurt, lemon'),
  m('sheetpan-sausage', 'Sheet-pan sausage and potatoes', 'chicken', 'Chicken or turkey sausage', 'potato', 'Baby potatoes', 'Brussels sprouts, peppers, onion', 'Mustard, rosemary, paprika'),
  m('fish-and-chips', 'Oven fish and chips', 'fish', 'Cod (panko crust)', 'potato', 'Oven chips', 'Mushy peas, slaw, lemon', 'Light tartar (yogurt, pickles, capers)'),
  m('stuffed-peppers', 'Stuffed peppers', 'beef', 'Lean ground beef or turkey', 'rice', 'Rice in the filling', 'Bell peppers, tomatoes, onion, spinach', 'Tomato sauce, a little cheese on top'),
  m('chicken-soup', 'Chicken noodle soup', 'chicken', 'Chicken breast', 'noodles', 'Egg noodles', 'Carrots, celery, onion, spinach', 'Stock, thyme, lemon, black pepper'),
  m('jambalaya', 'Chicken and shrimp jambalaya', 'seafood', 'Chicken + shrimp (+ a little turkey sausage)', 'rice', 'Rice', 'Peppers, celery, onion, tomatoes', 'Cajun spices, hot sauce'),
  m('pierogi-plate', 'Pierogi with chicken sausage', 'chicken', 'Chicken sausage', 'dumpling', 'Pierogi (count = carbs)', 'Sautéed cabbage and onions, side salad', 'Mustard, Greek yogurt, dill'),
  m('waffle-chicken', 'Chicken and waffles (lighter)', 'chicken', 'Air-fried chicken tenders', 'bread', 'Whole-grain waffle', 'Side salad, berries', 'Hot honey (a drizzle), hot sauce'),
  m('protein-pancakes', 'Breakfast for dinner: protein pancakes', 'egg', 'Eggs, egg whites, Greek yogurt', 'grain', 'Oat or pancake mix', 'Berries; side of sautéed spinach and tomato', 'Sugar-free syrup, cinnamon'),
  m('cod-curry', 'Coconut-lime fish curry (light)', 'fish', 'Cod or other white fish', 'rice', 'Jasmine rice', 'Spinach, peppers, tomatoes, green beans', 'Light coconut milk, curry paste, lime'),
  m('pork-tenderloin', 'Honey-mustard pork with roast potatoes', 'pork', 'Pork tenderloin', 'potato', 'Roast potatoes', 'Green beans, carrots', 'Mustard with a little honey, thyme'),
  m('tofu-peanut', 'Crispy tofu peanut noodle salad', 'veggie', 'Firm tofu or edamame', 'noodles', 'Rice noodles', 'Cabbage, carrot, cucumber, peppers, herbs', 'Light peanut-lime dressing (PB2 or a spoon of peanut butter)'),
  m('egg-fried-cauli', 'Steak and eggs with hash browns', 'beef', 'Sirloin steak + egg', 'potato', 'Hash browns (oven)', 'Peppers, onions, mushrooms, tomatoes', 'Salsa, hot sauce'),
];

export const byId = new Map(MEALS.map((x) => [x.id, x]));

export interface MealWeek {
  id: string; week: string; ids: string[]; // week = the Saturday it starts (Sunday for weeks saved before December 2026)
  /** The meals chosen for the week (up to PICKS); locked once complete. */
  picked?: string[]; locked?: boolean;
  /** Meals of your own counted among the week's picks (names only; not in the grocery list). */
  own?: string[];
  /** Portions to cook of each picked app meal (default: MealPrefs.portions). */
  portions?: Record<string, number>;
  /** Grocery items checked off (GroceryItem keys). */
  got?: string[];
}
export interface MealPrefs {
  id: string; liked: string[]; hidden: string[]; shown: { week: string; ids: string[] }[];
  /** Portions a recipe makes. */ portions?: number;
  /** Grocery estimates: raw protein and dry carbs per portion, in grams. */ proteinG?: number; carbG?: number;
}
/** Each meal is eaten three times a week by two people. */
export const DEFAULT_PORTIONS = 6;
/** Meals chosen each week. */
export const PICKS = 3;
export const PREF_DEFAULTS: MealPrefs = { id: 'main', liked: [], hidden: [], shown: [] };

/** The Saturday this meal week started (planning and shopping happen on Saturday), as a local date. */
export function thisWeek(d = new Date()) {
  const x = new Date(d);
  x.setDate(x.getDate() - ((x.getDay() + 1) % 7));
  return localDate(x);
}

/** A meal by id: a combined idea, or (saved before the combiner) a written or generated one, rebuilt from its id. */
export function mealFor(id: string): Meal | null {
  return mixed(id) ?? byId.get(id) ?? generated(id);
}

/** The dish an id stands for: ideas differing only in vegetables (or fat source) are the same dish. */
export const dishKey = (id: string) => (id.startsWith('g.') || id.startsWith('m.') ? id.split('.').slice(0, 5).join('.') : id);

/** Weeks of shown ideas remembered, so no dish comes back within about a year. */
export const HISTORY_WEEKS = 52;

/** One idea from a cuisine: not hidden, not shown in the last year, not one of avoid (relaxing the year rule if needed). */
export function pickIn(prefs: MealPrefs, ck: string, avoid: string[] = []): string | null {
  const recent = new Set(prefs.shown.flatMap((w) => w.ids).map(dishKey));
  const hidden = new Set(prefs.hidden.map(dishKey));
  const taken = new Set(avoid.map(dishKey));
  for (let tries = 0; tries < 120; tries++) {
    const id = randomMixIdIn(ck);
    const k = dishKey(id);
    if (hidden.has(k) || taken.has(k) || (tries < 80 && recent.has(k))) continue;
    return id;
  }
  return null;
}

/** One fresh idea per cuisine. */
export function dealAll(prefs: MealPrefs, avoid: string[] = []): string[] {
  return CUISINE_KEYS.map((ck) => pickIn(prefs, ck, avoid)).filter((x): x is string => !!x);
}

/**
 * Picks `n` freshly combined meals: never a hidden dish, none shown in the
 * remembered weeks, each from a different cuisine and, where possible, a
 * different protein family, with a different carb family (relaxed to two of a
 * kind if nothing fits). The written list and the older generator only serve
 * ideas saved before the combiner.
 */
export function pick(prefs: MealPrefs, n: number, keep: string[] = [], avoid: string[] = []): string[] {
  const recent = new Set(prefs.shown.flatMap((w) => w.ids).map(dishKey));
  const hidden = new Set(prefs.hidden.map(dishKey));
  const out = [...keep];
  const taken = () => new Set([...out, ...avoid].map(dishKey));
  for (let tries = 0; out.length < n && tries < 500; tries++) {
    const strict = tries < 250;
    const used = out.map(mealFor).filter((x): x is Meal => !!x);
    // a swap also moves away from the cuisine of the idea it replaces
    const skip = [...used, ...avoid.map(mealFor).filter((x): x is Meal => !!x)];
    const id = randomMixId(new Set(skip.map((u) => u.cuisine).filter((c): c is string => !!c)));
    const meal = mealFor(id);
    if (!meal) continue;
    const k = dishKey(id);
    if (hidden.has(k) || taken().has(k) || (strict && recent.has(k))) continue;
    if (strict && used.some((u) => u.group === meal.group)) continue;
    if (used.filter((u) => u.carbGroup === meal.carbGroup).length >= (strict ? 1 : 2)) continue;
    out.push(id);
  }
  return out;
}
