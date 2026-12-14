/**
 * The meal combiner: every idea is put together fresh from an ingredient list.
 *
 * Each cuisine lists, from shared catalogs, the proteins it uses, its dish
 * formats (each carries the carb to weigh), its sauces and seasonings, its fat
 * sources and a vegetable pool. An idea is one protein + one format + one sauce
 * + one fat, with three or four vegetables drawn from the pool by a seed:
 * "Chermoula lamb with pearl couscous · almonds · carrots, zucchini, fennel".
 * Parts stay within one cuisine so combinations make sense.
 *
 * An idea's id names its parts (`m.<cuisine>.<format>.<protein>.<sauce>.<fat>.<veg seed>`),
 * so it can be rebuilt from a saved id; favourites, hidden ideas and saved weeks
 * store nothing else. Keys must never be renamed or reused (a missing key just
 * drops that idea). New cuisines, formats, sauces, proteins and fats can be
 * added freely; changing a vegetable pool changes the vegetables of saved ideas.
 */
import type { Meal } from './mealdata';

interface Protein { name: string; group: string; weigh: string }
interface Format { k: string; title: string; carb: string; group: string } // title: {s} sauce, {p} protein
interface Sauce { k: string; adj: string; desc: string }
interface Cuisine { k: string; label: string; formats: Format[]; proteins: string[]; sauces: Sauce[]; fats: string[]; veg: string[] }

/* ---------- shared catalogs ---------- */

export const PROTEINS: Record<string, Protein> = {
  ch: { name: 'chicken', group: 'chicken', weigh: 'Chicken breast' },
  ct: { name: 'chicken thigh', group: 'chicken', weigh: 'Skinless chicken thigh' },
  cs: { name: 'chicken sausage', group: 'chicken', weigh: 'Chicken sausage' },
  tk: { name: 'turkey', group: 'turkey', weigh: 'Lean ground turkey' },
  ts: { name: 'turkey sausage', group: 'turkey', weigh: 'Turkey sausage (plus eggs if the plan allows)' },
  st: { name: 'steak', group: 'beef', weigh: 'Lean steak (sirloin, flank)' },
  be: { name: 'beef', group: 'beef', weigh: 'Lean ground beef' },
  bi: { name: 'bison', group: 'beef', weigh: 'Ground bison (or lean ground beef)' },
  po: { name: 'pork', group: 'pork', weigh: 'Pork tenderloin' },
  gp: { name: 'ground pork', group: 'pork', weigh: 'Lean ground pork' },
  pc: { name: 'pork chop', group: 'pork', weigh: 'Boneless pork chop' },
  la: { name: 'lamb', group: 'lamb', weigh: 'Lean lamb (leg or ground)' },
  sh: { name: 'shrimp', group: 'seafood', weigh: 'Shrimp' },
  sc: { name: 'scallop', group: 'seafood', weigh: 'Sea scallops' },
  mu: { name: 'mussel', group: 'seafood', weigh: 'Mussels (weighed out of the shell)' },
  sq: { name: 'calamari', group: 'seafood', weigh: 'Squid' },
  sa: { name: 'salmon', group: 'fish', weigh: 'Salmon fillet' },
  ss: { name: 'smoked salmon', group: 'fish', weigh: 'Smoked salmon (plus eggs if the plan allows)' },
  co: { name: 'cod', group: 'fish', weigh: 'Cod or haddock' },
  ti: { name: 'white fish', group: 'fish', weigh: 'Tilapia, sole or another mild white fish' },
  ha: { name: 'halibut', group: 'fish', weigh: 'Halibut' },
  tr: { name: 'trout', group: 'fish', weigh: 'Rainbow or steelhead trout' },
  tu: { name: 'tuna', group: 'fish', weigh: 'Tuna steak or canned tuna' },
  mm: { name: 'mahi-mahi', group: 'fish', weigh: 'Mahi-mahi (frozen) or another firm white fish' },
  to: { name: 'tofu', group: 'veggie', weigh: 'Firm or extra-firm tofu' },
  te: { name: 'tempeh', group: 'veggie', weigh: 'Tempeh' },
  pa: { name: 'paneer', group: 'veggie', weigh: 'Light paneer' },
  eg: { name: 'eggs', group: 'egg', weigh: 'Eggs and egg whites' },
};

const FATS: Record<string, string> = {
  oo: 'Olive oil', ao: 'Avocado oil', so: 'Sesame oil', av: 'Avocado', ol: 'Olives', bu: 'Butter', gh: 'Ghee',
  nk: 'Spiced butter', cm: 'Light coconut milk', cf: 'Toasted coconut flakes', my: 'Light mayo',
  fe: 'Feta', pm: 'Parmesan', mz: 'Light mozzarella', ri: 'Ricotta', gc: 'Goat cheese', gy: 'Gruyère',
  mc: 'Manchego', cj: 'Feta', qf: 'Cheese curds', cd: 'Light cheddar', bc: 'Blue cheese', cr: 'Light cream cheese',
  ta: 'Tahini', pe: 'Peanuts', pb: 'Peanut butter', ca: 'Cashews', al: 'Almonds', wa: 'Walnuts', pi: 'Pistachios',
  pn: 'Pine nuts', hz: 'Hazelnuts', pk: 'Pecans', md: 'Macadamia nuts', bn: 'Brazil nuts', ps: 'Pumpkin seeds',
  sf: 'Sunflower seeds', ss: 'Sesame seeds', cc: 'Chili crisp',
};

const F = (k: string, title: string, carb: string, group: string): Format => ({ k, title, carb, group });
const S = (k: string, adj: string, desc: string): Sauce => ({ k, adj, desc });
const keys = (s: string) => s.split(' ');

/* ---------- cuisines ---------- */

const CUISINES: Cuisine[] = [
  {
    k: 'mx', label: 'Mexican',
    formats: [
      F('ta', '{s} {p} tacos', 'Corn or flour tortillas', 'tortilla'), F('bb', '{s} {p} burrito bowl', 'Cilantro-lime rice', 'rice'),
      F('qu', '{s} {p} quesadilla', 'Flour tortilla', 'tortilla'), F('en', '{s} {p} enchiladas', 'Corn tortillas', 'tortilla'),
      F('to', '{s} {p} tostadas', 'Tostada shells', 'tortilla'), F('sk', '{s} {p} and sweet potato skillet', 'Sweet potato', 'potato'),
      F('bw', '{s} {p} burrito', 'Large flour tortilla', 'tortilla'), F('nc', '{s} {p} nacho plate', 'Baked tortilla chips', 'tortilla'),
      F('po', '{s} {p} tortilla soup', 'Corn tortillas, baked into strips', 'corn'), F('es', '{s} {p} with esquites', 'Corn kernels', 'corn'),
    ],
    proteins: keys('ch ct sh st be tk co po to mm'),
    sauces: [
      S('cl', 'Chipotle-lime', 'Chipotle-yogurt crema, lime'), S('fa', 'Fajita-spiced', 'Fajita spices, salsa'),
      S('sv', 'Salsa verde', 'Jarred salsa verde, cilantro, lime'), S('ad', 'Adobo', 'Adobo spices, a squeeze of orange'),
      S('ap', 'Al pastor-style', 'Chili, smoked paprika and orange, a little grilled pineapple'), S('av', 'Avocado-lime', 'Avocado-yogurt sauce, lime, chili'),
      S('mo', 'Mole-spiced', 'Quick mole: chili, cocoa, peanut and tomato'), S('ti', 'Tinga-style', 'Chipotle-tomato tinga sauce'),
      S('sr', 'Salsa roja', 'Roasted tomato and chipotle salsa'), S('cj', 'Cilantro-jalapeño', 'Blended cilantro, jalapeño and lime'),
      S('tj', 'Chili-lime', 'Chili powder, lime zest, fresh lime'), S('ao', 'Chili-orange', 'Chili powder, orange zest, cumin'),
    ],
    fats: keys('av cj qf ps oo cd'),
    veg: ['Peppers and onions', 'Shredded cabbage', 'Pico de gallo', 'Romaine', 'Radish', 'Jalapeño', 'Zucchini', 'Cherry tomatoes', 'Green peppers', 'Pickled red onion', 'Cauliflower rice', 'Cucumber', 'Spinach', 'Corn', 'Mushrooms'],
  },
  {
    k: 'kr', label: 'Korean',
    formats: [
      F('rb', '{s} {p} rice bowl', 'Short-grain rice', 'rice'), F('bi', '{s} {p} bibimbap', 'Rice', 'rice'),
      F('lw', '{s} {p} lettuce wraps with rice', 'Rice on the side', 'rice'), F('jc', '{s} {p} japchae', 'Glass noodles', 'noodles'),
      F('fr', '{s} {p} kimchi fried rice', 'Day-old rice', 'rice'), F('cn', '{s} {p} cold noodle bowl', 'Soba (buckwheat) noodles', 'noodles'),
      F('tb', '{s} {p} with crispy rice', 'Rice, pan-crisped', 'rice'), F('gb', '{s} {p} gimbap bowl', 'Rice', 'rice'),
      F('ud', '{s} {p} udon stir-fry', 'Udon noodles', 'noodles'), F('sp', '{s} {p} with roasted sweet potato', 'Sweet potato', 'potato'),
    ],
    proteins: keys('ch ct be st po gp to sh sq eg'),
    sauces: [
      S('go', 'Gochujang', 'Gochujang glaze (thin, light)'), S('bu', 'Bulgogi-style', 'Soy, garlic, pear or apple, sesame'),
      S('gs', 'Garlic-soy', 'Soy, garlic, ginger, scallions'), S('ss', 'Spicy sesame', 'Chili flakes, sesame seeds, a little vinegar'),
      S('ya', 'Yangnyeom-style', 'Sweet-spicy yangnyeom glaze, light'), S('dj', 'Miso-garlic', 'Miso, garlic, a little honey'),
      S('gg', 'Ginger-scallion', 'Ginger, scallion, soy, rice vinegar'), S('kc', 'Kimchi-braised', 'Simmered with kimchi and its juice'),
      S('sh', 'Soy-honey', 'Soy, a little honey, garlic'), S('gl', 'Chili-lime', 'Chili flakes, lime, garlic'),
    ],
    fats: keys('so ss av pe cc'),
    veg: ['Kimchi', 'Cucumber', 'Spinach', 'Bean sprouts', 'Carrot', 'Zucchini', 'Mushrooms', 'Scallions', 'Lettuce cups', 'Radish', 'Napa cabbage', 'Bok choy', 'Shiitake', 'Pickled cucumber', 'Toasted seaweed', 'Peppers'],
  },
  {
    k: 'jp', label: 'Japanese',
    formats: [
      F('do', '{s} {p} donburi', 'Rice', 'rice'), F('so', '{s} {p} soba bowl', 'Soba noodles', 'noodles'),
      F('ud', '{s} {p} udon stir-fry', 'Udon noodles', 'noodles'), F('su', '{s} {p} sushi bowl', 'Sushi rice', 'rice'),
      F('ra', '{s} {p} ramen', 'Ramen noodles (no flavour packet)', 'noodles'), F('ys', '{s} {p} yakisoba', 'Yakisoba noodles', 'noodles'),
      F('on', '{s} {p} with onigiri', 'Rice balls', 'rice'), F('ok', '{s} {p} okonomiyaki', 'Okonomiyaki batter (flour)', 'grain'),
    ],
    proteins: keys('sa tu sh ch ct be to sc co eg po'),
    sauces: [
      S('te', 'Teriyaki', 'Light teriyaki (soy, mirin, ginger)'), S('mi', 'Miso-glazed', 'White miso, mirin, a little honey'),
      S('po', 'Ponzu-style', 'Soy and lemon, scallions, chili'), S('yu', 'Citrus-pepper', 'Lemon zest, chili, soy'),
      S('go', 'Sesame-goma', 'Goma sesame dressing (light)'), S('ka', 'Katsu-style', 'Panko, oven-baked, a quick katsu sauce'),
      S('sh', 'Shio', 'Salt, mirin, ginger, scallion'), S('wa', 'Wasabi-soy', 'Soy with a little wasabi'),
      S('gi', 'Ginger', 'Shogayaki-style ginger-soy'), S('cu', 'Curry', 'Japanese curry sauce (light roux)'),
    ],
    fats: keys('so ss av my'),
    veg: ['Edamame', 'Cucumber', 'Seaweed', 'Pickled ginger', 'Scallions', 'Shiitake', 'Bok choy', 'Spinach', 'Carrot', 'Daikon', 'Napa cabbage', 'Snap peas', 'Bean sprouts', 'Mushrooms', 'Cabbage', 'Asparagus'],
  },
  {
    k: 'th', label: 'Thai',
    formats: [
      F('ja', '{s} {p} with jasmine rice', 'Jasmine rice', 'rice'), F('fr', '{s} {p} Thai fried rice', 'Day-old jasmine rice', 'rice'),
      F('sn', '{s} {p} stir-fried rice noodles', 'Wide rice noodles', 'noodles'), F('ns', '{s} {p} noodle soup', 'Rice noodles', 'noodles'),
      F('nd', '{s} {p} noodle salad', 'Rice vermicelli', 'noodles'), F('lc', '{s} {p} lettuce cups with rice', 'Jasmine rice', 'rice'),
      F('br', '{s} {p} with brown rice', 'Brown rice', 'rice'),
    ],
    proteins: keys('ch ct sh st gp po to sq co mu'),
    sauces: [
      S('gc', 'Green curry', 'Green curry paste, light coconut milk'), S('rc', 'Red curry', 'Red curry paste, light coconut milk'),
      S('pn', 'Panang-style', 'Red curry with peanut, lime zest'), S('ms', 'Massaman-style', 'Red curry, cinnamon and cumin, a little peanut'),
      S('hb', 'Basil-chili', 'Kra pao-style: garlic, chili, basil, a little oyster sauce'), S('lg', 'Lemongrass-lime', 'Lemongrass, lime, fish sauce'),
      S('sa', 'Satay', 'Light peanut satay sauce'), S('sc', 'Sweet chili', 'Sweet chili sauce (light), lime'),
      S('ty', 'Tom yum-style', 'Hot-sour broth: lemongrass, ginger, lime'), S('gp', 'Garlic-pepper', 'Garlic, white pepper, cilantro'),
      S('ta', 'Sweet-sour', 'Lime, brown sugar, fish sauce, chili'),
    ],
    fats: keys('pe ca cm cf'),
    veg: ['Basil', 'Bell peppers', 'Green beans', 'Bamboo shoots', 'Eggplant', 'Bean sprouts', 'Carrot', 'Cabbage', 'Cucumber', 'Snow peas', 'Baby corn', 'Mushrooms', 'Shallots', 'Cherry tomatoes', 'Bok choy', 'Cilantro and mint'],
  },
  {
    k: 'vn', label: 'Vietnamese',
    formats: [
      F('bv', '{s} {p} vermicelli bowl', 'Rice vermicelli', 'noodles'), F('bm', '{s} {p} banh mi', 'Baguette', 'bread'),
      F('ph', '{s} {p} pho-style soup', 'Rice noodles', 'noodles'), F('rp', '{s} {p} rice plate', 'Jasmine rice', 'rice'),
      F('sr', '{s} {p} fresh spring rolls', 'Rice paper and vermicelli', 'noodles'), F('gr', '{s} {p} with garlic rice', 'Rice', 'rice'),
      F('cr', '{s} {p} crispy rice salad', 'Crisped rice', 'rice'),
    ],
    proteins: keys('ch ct po pc st be sh co to sq ti'),
    sauces: [
      S('lg', 'Lemongrass', 'Lemongrass, garlic, fish sauce'), S('ca', 'Caramel-pepper', 'Light caramel, black pepper, fish sauce'),
      S('nc', 'Nuoc cham', 'Nuoc cham dressing, chili'), S('gl', 'Garlic-lime', 'Garlic, lime, chili'),
      S('fs', 'Five-spice', 'Five-spice, garlic, a little honey'), S('cl', 'Chili-lemongrass', 'Chili, lemongrass, shallot'),
      S('gi', 'Ginger', 'Ginger, fish sauce, scallion'), S('td', 'Turmeric-dill', 'Cha ca-style turmeric and dill'),
      S('hl', 'Herb-lime', 'Mint, cilantro, lime'),
    ],
    fats: keys('pe ca ao av'),
    veg: ['Lettuce', 'Mint', 'Cilantro', 'Basil', 'Pickled carrot and daikon', 'Cucumber', 'Bean sprouts', 'Scallions', 'Jalapeño', 'Cabbage', 'Bok choy', 'Watercress', 'Shallots', 'Snow peas'],
  },
  {
    k: 'cn', label: 'Chinese',
    formats: [
      F('sr', '{s} {p} with steamed rice', 'Jasmine rice', 'rice'), F('fr', '{s} {p} fried rice', 'Day-old rice', 'rice'),
      F('lm', '{s} {p} lo mein', 'Egg noodles', 'noodles'), F('cf', '{s} {p} chow fun', 'Wide rice noodles', 'noodles'),
      F('ns', '{s} {p} noodle soup', 'Wheat noodles', 'noodles'), F('lw', '{s} {p} lettuce wraps with rice', 'Rice on the side', 'rice'),
      F('cg', '{s} {p} congee', 'Rice, cooked into congee', 'rice'), F('ba', '{s} {p} bao', 'Steamed bao buns', 'bread'),
      F('br', '{s} {p} with brown rice', 'Brown rice', 'rice'),
    ],
    proteins: keys('ch ct st be po gp sh sc co to'),
    sauces: [
      S('kp', 'Kung pao', 'Kung pao sauce, chili flakes'), S('gs', 'Garlic-sauce', 'Garlic, soy, rice vinegar'),
      S('bb', 'Black bean', 'Black bean garlic sauce'), S('gt', 'General Tso-style', 'Light sweet-spicy glaze'),
      S('sz', 'Sichuan-style', 'Chili-garlic sauce, black pepper'), S('ho', 'Hoisin-ginger', 'Hoisin, ginger, garlic'),
      S('mp', 'Mapo-style', 'Chili-garlic sauce, miso, a little stock'), S('sp', 'Salt-and-pepper', 'Salt, white pepper, chili, garlic'),
      S('le', 'Lemon', 'Light lemon sauce'), S('ss', 'Sweet-and-sour', 'Light sweet and sour sauce'),
      S('oy', 'Oyster-sauce', 'Oyster sauce, garlic, a little soy'), S('cg', 'Chili-garlic', 'Chili-garlic sauce'),
      S('gs2', 'Ginger-scallion', 'Ginger-scallion relish'), S('cs', 'Char siu-style', 'Five-spice, hoisin, a little honey'),
    ],
    fats: keys('so ca pe cc ss'),
    veg: ['Broccoli', 'Bok choy', 'Snow peas', 'Peppers', 'Onion', 'Mushrooms', 'Water chestnuts', 'Bamboo shoots', 'Celery', 'Carrot', 'Napa cabbage', 'Bean sprouts', 'Zucchini', 'Scallions', 'Eggplant', 'Green beans'],
  },
  {
    k: 'in', label: 'Indian',
    formats: [
      F('ri', '{s} {p} with basmati rice', 'Basmati rice', 'rice'), F('na', '{s} {p} with naan', 'Naan', 'bread'),
      F('bi', '{s} {p} biryani-style rice', 'Basmati rice', 'rice'), F('ro', '{s} {p} with roti', 'Whole-wheat roti', 'bread'),
      F('kr', '{s} {p} kathi roll', 'Paratha or roti wrap', 'bread'), F('pu', '{s} {p} pulao', 'Basmati pulao', 'rice'),
      F('sp', '{s} {p} with spiced potatoes', 'Potatoes', 'potato'), F('dr', '{s} {p} with dal and rice', 'Rice (plus a little dal)', 'rice'),
    ],
    proteins: keys('ch ct la sh co ti pa to eg tk'),
    sauces: [
      S('tm', 'Tikka masala', 'Light tikka masala (yogurt, tomato)'), S('bu', 'Butter-style', 'Light butter-chicken-style sauce'),
      S('vi', 'Vindaloo', 'Vindaloo spices, vinegar, chili'), S('ko', 'Korma', 'Light korma (yogurt, cardamom)'),
      S('sa', 'Saag', 'Spinach and mustard greens, garlic'), S('ta', 'Tandoori', 'Tandoori yogurt marinade, lemon'),
      S('ma', 'Madras', 'Madras curry, tomato, lemon'), S('ja', 'Jalfrezi', 'Jalfrezi: peppers, tomato, chili'),
      S('rj', 'Rogan josh', 'Rogan josh spices, yogurt'), S('ch', 'Chettinad', 'Chettinad spices, black pepper, fennel'),
      S('ka', 'Kadai', 'Coriander and cumin, peppers, tomato'), S('gc', 'Goan coconut', 'Goan spices, light coconut milk'),
      S('ac', 'Achari', 'Pickling spices, mustard seed, yogurt'),
    ],
    fats: keys('gh ca al cm'),
    veg: ['Spinach', 'Cauliflower', 'Peas', 'Onion', 'Tomato', 'Peppers', 'Broccoli', 'Eggplant', 'Green beans', 'Cucumber raita', 'Carrot', 'Zucchini', 'Cabbage', 'Mushrooms'],
  },
  {
    k: 'gr', label: 'Greek',
    formats: [
      F('pi', '{s} {p} pita', 'Pita', 'bread'), F('or', '{s} {p} with lemon orzo', 'Orzo', 'pasta'),
      F('lp', '{s} {p} with lemon potatoes', 'Potatoes', 'potato'), F('hr', '{s} {p} with herbed rice', 'Rice', 'rice'),
      F('gb', '{s} {p} grain bowl', 'Bulgur', 'grain'), F('gy', '{s} {p} gyro plate', 'Warm pita', 'bread'),
      F('fl', '{s} {p} flatbread', 'Flatbread', 'bread'), F('pa', '{s} {p} pasta', 'Whole-wheat pasta', 'pasta'),
    ],
    proteins: keys('ch ct la po sh co sa sq tk be'),
    sauces: [
      S('lo', 'Lemon-oregano', 'Lemon, oregano, garlic'), S('tz', 'Tzatziki', 'Tzatziki, dill'),
      S('so', 'Souvlaki-style', 'Souvlaki marinade: lemon, oregano, garlic'), S('gl', 'Garlic-lemon', 'Garlic, lemon, parsley'),
      S('tc', 'Tomato-cinnamon', 'Kokkinisto-style tomato, cinnamon, bay'), S('dy', 'Dill-yogurt', 'Dill and Greek yogurt'),
      S('hc', 'Herb-and-caper', 'Parsley, capers, lemon'), S('sp', 'Spinach-dill', 'Spanakopita-style spinach, dill, scallion'),
      S('rp', 'Red pepper', 'Roasted red pepper sauce'), S('kt', 'Kalamata-tomato', 'Tomato, a few kalamatas, oregano'),
    ],
    fats: keys('fe ol oo wa'),
    veg: ['Cucumber', 'Tomato', 'Red onion', 'Romaine', 'Peppers', 'Spinach', 'Zucchini', 'Eggplant', 'Artichoke hearts', 'Green beans', 'Cherry tomatoes', 'Kale', 'Pepperoncini', 'Leeks', 'Fennel'],
  },
  {
    k: 'lv', label: 'Middle Eastern',
    formats: [
      F('pi', '{s} {p} pita', 'Pita', 'bread'), F('vr', '{s} {p} with vermicelli rice', 'Rice with toasted vermicelli', 'rice'),
      F('cc', '{s} {p} with couscous', 'Couscous', 'grain'), F('fk', '{s} {p} bulgur bowl', 'Bulgur', 'grain'),
      F('tb', '{s} {p} with tabbouleh', 'Bulgur', 'grain'), F('mn', '{s} {p} manakish', 'Flatbread', 'bread'),
      F('bh', '{s} {p} with spiced potatoes', 'Potatoes (batata harra)', 'potato'), F('mj', '{s} {p} mujaddara bowl', 'Rice and lentils', 'rice'),
    ],
    proteins: keys('ch ct la be st sh co eg tk to'),
    sauces: [
      S('sw', 'Shawarma-spiced', 'Shawarma spices, garlic yogurt'), S('za', "Za'atar-style", 'Thyme, sesame and lemon zest'),
      S('sl', 'Lemon-onion', 'Lemon zest, lemony red onion'), S('tl', 'Tahini-lemon', 'Thin tahini-lemon drizzle'),
      S('to', 'Garlic toum', 'Light toum-style garlic sauce'), S('bh', 'Baharat-spiced', 'Warm spices (paprika, cumin, cinnamon), lemon'),
      S('tw', 'Tawook', 'Shish tawook marinade: yogurt, garlic, paprika'), S('pm', 'Pomegranate-glazed', 'Pomegranate juice reduced with balsamic, cumin'),
      S('ap', 'Chili-paprika', 'Paprika and chili flakes, garlic, lemon'), S('kf', 'Kofta-spiced', 'Cumin, parsley, onion'),
    ],
    fats: keys('ta oo pi ol al'),
    veg: ['Cucumber', 'Tomato', 'Parsley', 'Red onion', 'Lettuce', 'Pickled red onion', 'Radish', 'Eggplant', 'Peppers', 'Cauliflower', 'Zucchini', 'Mint', 'Pickles', 'Cabbage', 'Arugula'],
  },
  {
    k: 'it', label: 'Italian',
    formats: [
      F('pe', '{s} {p} penne', 'Penne', 'pasta'), F('sp', '{s} {p} spaghetti', 'Spaghetti', 'pasta'),
      F('li', '{s} {p} linguine', 'Linguine', 'pasta'), F('rg', '{s} {p} rigatoni', 'Rigatoni', 'pasta'),
      F('gn', '{s} {p} gnocchi', 'Potato gnocchi', 'potato'), F('po', '{s} {p} with polenta', 'Polenta', 'corn'),
      F('rs', '{s} {p} risotto', 'Arborio rice', 'rice'), F('fa', '{s} {p} barley bowl', 'Pearl barley', 'grain'),
      F('pz', '{s} {p} flatbread pizza', 'Thin flatbread or crust', 'bread'), F('ci', '{s} {p} on ciabatta', 'Ciabatta', 'bread'),
      F('or', '{s} {p} orzo', 'Orzo', 'pasta'), F('rp', '{s} {p} with rosemary potatoes', 'Potatoes', 'potato'),
    ],
    proteins: keys('ch ct sh sc sa co tk be cs po mu sq'),
    sauces: [
      S('ma', 'Marinara', 'Marinara, basil'), S('pe', 'Pesto', 'Basil pesto (a spoonful)'),
      S('lg', 'Lemon-garlic', 'Lemon, garlic, parsley'), S('ar', 'Arrabbiata', 'Spicy tomato, garlic, chili'),
      S('pu', 'Puttanesca', 'Tomato, capers, a few olives, anchovy'), S('ca', 'Cacciatore-style', 'Tomato, peppers, rosemary'),
      S('pi', 'Piccata', 'Lemon, capers, white wine'), S('mr', 'Marsala', 'Marsala wine and mushroom sauce (light)'),
      S('sd', 'Sun-dried tomato', 'Sun-dried tomato and basil'), S('rp', 'Roasted red pepper', 'Blended roasted pepper sauce'),
      S('sv', 'Salsa verde', 'Italian salsa verde: parsley, capers, lemon'), S('gc', 'Garlic-chili', 'Aglio e olio-style garlic and chili'),
      S('vo', 'Rosé sauce', 'Light tomato-cream (rosée) sauce'), S('ba', 'Balsamic', 'Balsamic glaze, basil'),
      S('rl', 'Rosemary-lemon', 'Rosemary, lemon zest, garlic'), S('fd', 'Fra diavolo', 'Spicy tomato, oregano, chili'),
    ],
    fats: keys('oo pm mz pn ri ol'),
    veg: ['Spinach', 'Cherry tomatoes', 'Zucchini', 'Broccoli', 'Mushrooms', 'Arugula', 'Peppers', 'Eggplant', 'Artichoke hearts', 'Asparagus', 'Kale', 'Onion', 'Fennel', 'Peas', 'Green beans', 'Radicchio'],
  },
  {
    k: 'fr', label: 'French',
    formats: [
      F('bp', '{s} {p} with roasted baby potatoes', 'Baby potatoes', 'potato'), F('ln', '{s} {p} with French lentils', 'French green lentils', 'grain'),
      F('bg', '{s} {p} with baguette', 'Baguette', 'bread'), F('hr', '{s} {p} with herbed rice', 'Rice', 'rice'),
      F('pu', '{s} {p} with potato purée', 'Mashed potatoes', 'potato'), F('ga', '{s} {p} galette', 'Buckwheat crêpe', 'grain'),
      F('tt', '{s} {p} tartine', 'Sourdough toast', 'bread'),
    ],
    proteins: keys('ch ct st po pc sa co tr ha mu la eg'),
    sauces: [
      S('dj', 'Dijon', 'Dijon mustard, white wine, thyme'), S('pr', 'Provençal', 'Tomato, garlic, herbes de Provence'),
      S('hp', 'Herbes de Provence', 'Herbes de Provence, lemon'), S('bb', 'Beurre blanc-style', 'Light lemon and white wine sauce'),
      S('ta', 'Tarragon', 'Tarragon, shallot, a little cream'), S('me', 'Meunière', 'Lemon, capers, parsley'),
      S('rw', 'Red wine', 'Red wine and shallot reduction'), S('ra', 'Ratatouille-style', 'Stewed tomato, peppers, thyme'),
      S('vi', 'Sauce vierge', 'Tomato, basil, lemon'), S('cs', 'Chasseur', 'Mushroom, tomato and white wine'),
      S('ap', 'Au poivre', 'Light peppercorn sauce'), S('mn', 'Marinière', 'White wine, garlic, parsley'),
    ],
    fats: keys('bu oo gy gc wa'),
    veg: ['Green beans', 'Leeks', 'Mushrooms', 'Shallots', 'Carrots', 'Spinach', 'Tomatoes', 'Zucchini', 'Eggplant', 'Fennel', 'Endive', 'Broccoli', 'Asparagus', 'Peas', 'Radishes', 'Mixed greens'],
  },
  {
    k: 'es', label: 'Spanish',
    formats: [
      F('pl', '{s} {p} paella-style rice', 'Short-grain or arborio rice', 'rice'), F('pb', '{s} {p} with bravas potatoes', 'Potatoes', 'potato'),
      F('bo', '{s} {p} bocadillo', 'Crusty roll', 'bread'), F('fi', '{s} {p} fideuà', 'Short thin noodles', 'pasta'),
      F('pt', '{s} {p} on pan con tomate', 'Toasted bread rubbed with tomato', 'bread'), F('sr', '{s} {p} with saffron rice', 'Rice', 'rice'),
    ],
    proteins: keys('ch ct sh sq mu co po st cs eg ha'),
    sauces: [
      S('aj', 'Garlic', 'Al ajillo: garlic, chili, parsley'), S('sp', 'Smoked paprika', 'Smoked paprika, garlic, lemon'),
      S('ro', 'Romesco', 'Romesco (pepper-almond) sauce'), S('st', 'Saffron-tomato', 'Saffron, tomato, garlic'),
      S('sh', 'Sherry-garlic', 'Sherry vinegar, garlic'), S('ch', 'Chorizo-spiced', 'Smoked paprika, garlic, fennel seed'),
      S('mv', 'Mojo verde', 'Cilantro-garlic mojo'), S('pq', 'Roasted pepper', 'Roasted red pepper sauce, smoked paprika'),
      S('lp', 'Lemon-parsley', 'Lemon, parsley, garlic'), S('so', 'Sofrito', 'Slow-cooked tomato, onion, pepper'),
    ],
    fats: keys('oo al mc ol hz'),
    veg: ['Bell peppers', 'Tomato', 'Onion', 'Peas', 'Green beans', 'Artichokes', 'Spinach', 'Zucchini', 'Roasted red peppers', 'Mushrooms', 'Arugula', 'Asparagus', 'Fennel', 'Mini sweet peppers'],
  },
  {
    k: 'pt', label: 'Portuguese',
    formats: [
      F('cp', '{s} {p} with crushed potatoes', 'Potatoes', 'potato'), F('tr', '{s} {p} with tomato rice', 'Rice', 'rice'),
      F('pr', '{s} {p} prego roll', 'Crusty roll', 'bread'), F('cv', '{s} {p} caldo verde-style soup', 'Potatoes', 'potato'),
      F('of', '{s} {p} with oven fries', 'Potato wedges', 'potato'), F('cb', '{s} {p} with crusty bread', 'Crusty bread', 'bread'),
    ],
    proteins: keys('ch ct co sa sq mu sh po st cs'),
    sauces: [
      S('pp', 'Piri-piri', 'Piri-piri chili, lemon, garlic'), S('gw', 'Garlic-white wine', 'Garlic, white wine, bay'),
      S('lc', 'Lemon-coriander', 'Lemon, coriander, garlic'), S('pg', 'Paprika-garlic', 'Sweet paprika paste, garlic, white wine'),
      S('bl', 'Bay leaf-garlic', 'Bay leaf, garlic, a splash of vinegar'), S('cg', 'Cilantro-garlic', 'Cilantro, garlic, lemon'),
      S('to', 'Tomato-onion', 'Cebolada: slow-cooked onion and tomato'),
    ],
    fats: keys('oo ol al'),
    veg: ['Kale', 'Tomato', 'Onion', 'Peppers', 'Green beans', 'Spinach', 'Carrots', 'Cabbage', 'Peas', 'Cilantro', 'Lettuce', 'Swiss chard', 'Zucchini'],
  },
  {
    k: 'ma', label: 'Moroccan',
    formats: [
      F('cc', '{s} {p} with couscous', 'Couscous', 'grain'), F('tg', '{s} {p} tagine with couscous', 'Couscous', 'grain'),
      F('pc', '{s} {p} with pearl couscous', 'Pearl couscous', 'grain'), F('kh', '{s} {p} with khobz', 'Flatbread', 'bread'),
      F('sp', '{s} {p} with roasted sweet potato', 'Sweet potato', 'potato'), F('sr', '{s} {p} with saffron rice', 'Rice', 'rice'),
    ],
    proteins: keys('ch ct la be co sh sa to eg tk'),
    sauces: [
      S('ch', 'Chermoula', 'Chermoula: cilantro, cumin, lemon, garlic'), S('ha', 'Harissa', 'Harissa paste, lemon'),
      S('rh', 'Ras el hanout-style', 'Warm spices (cumin, cinnamon, ginger), garlic'), S('pl', 'Lemon-olive', 'Lemon zest, a few green olives'),
      S('ac', 'Apricot-cinnamon', 'A few dried apricots, cinnamon, ginger'), S('sg', 'Saffron-ginger', 'Saffron, ginger, onion'),
      S('cp', 'Cumin-paprika', 'Cumin, paprika, lemon'), S('th', 'Tomato-harissa', 'Spiced tomato and harissa'),
      S('my', 'Mint-yogurt', 'Mint and yogurt'),
    ],
    fats: keys('al oo ol pi'),
    veg: ['Carrots', 'Zucchini', 'Tomato', 'Onion', 'Peppers', 'Eggplant', 'Butternut squash', 'Spinach', 'Cauliflower', 'Fennel', 'Turnips', 'Cilantro and parsley', 'Green beans', 'Red onion'],
  },
  {
    k: 'tr', label: 'Turkish',
    formats: [
      F('pd', '{s} {p} pide', 'Flatbread or naan', 'bread'), F('du', '{s} {p} dürüm wrap', 'Lavash', 'bread'),
      F('bp', '{s} {p} with bulgur pilaf', 'Bulgur', 'grain'), F('rp', '{s} {p} with rice pilaf', 'Rice', 'rice'),
      F('mp', '{s} {p} with manti-style pasta', 'Small pasta', 'pasta'), F('op', '{s} {p} with orzo pilaf', 'Orzo', 'pasta'),
    ],
    proteins: keys('ch ct la be tk co sa sh eg'),
    sauces: [
      S('ad', 'Adana-spiced', 'Chili flakes, cumin, lemony onions'), S('gy', 'Garlic-yogurt', 'Garlic yogurt, chili flakes'),
      S('ur', 'Smoky pepper', 'Smoked paprika, chili, lemon'), S('su', 'Lemon-onion', 'Lemon zest, red onion, parsley'),
      S('tp', 'Tomato-pepper', 'Tomato paste, paprika, cumin'), S('ld', 'Lemon-dill', 'Lemon and dill'),
      S('is', 'Iskender-style', 'Light tomato sauce, yogurt'), S('po', 'Pomegranate', 'Pomegranate juice reduced with balsamic, mint'),
      S('ke', 'Kebab-spiced', 'Paprika, cumin, oregano'),
    ],
    fats: keys('oo wa pi fe'),
    veg: ['Tomato', 'Cucumber', 'Peppers', 'Red onion', 'Parsley', 'Eggplant', 'Zucchini', 'Lettuce', 'Pickled peppers', 'Spinach', 'Green beans', 'Cabbage', 'Mint', 'Arugula'],
  },
  {
    k: 'pe', label: 'Peruvian',
    formats: [
      F('gr', '{s} {p} with garlic rice', 'Rice', 'rice'), F('sa', '{s} {p} saltado', 'Potato wedges', 'potato'),
      F('qb', '{s} {p} quinoa bowl', 'Quinoa', 'grain'), F('ch', '{s} {p} chaufa fried rice', 'Day-old rice', 'rice'),
      F('sp', '{s} {p} with sweet potato', 'Sweet potato', 'potato'), F('cn', '{s} {p} with choclo', 'Corn on the cob', 'corn'),
    ],
    proteins: keys('ch ct st co ti sh sq sa to'),
    sauces: [
      S('aa', 'Ají amarillo-style', 'Yellow pepper and chili, lime, garlic'), S('av', 'Ají verde', 'Ají verde (cilantro-jalapeño, light)'),
      S('an', 'Anticucho-style', 'Paprika, chili, cumin, vinegar'), S('lt', 'Leche de tigre', 'Lime, chili, red onion, cilantro'),
      S('hu', 'Huancaína-style', 'Light huancaína sauce'), S('sa', 'Soy-chili', 'Soy, chili, vinegar'),
      S('br', 'Brasa-spiced', 'Pollo a la brasa spices: cumin, paprika, garlic'), S('ro', 'Rocoto-style', 'Red chili, lime'),
    ],
    fats: keys('av qf oo pe'),
    veg: ['Red onion', 'Tomato', 'Peppers', 'Cilantro', 'Lettuce', 'Green beans', 'Cucumber', 'Spinach', 'Zucchini', 'Carrots', 'Peas', 'Pickled red onion'],
  },
  {
    k: 'br', label: 'Brazilian',
    formats: [
      F('rb', '{s} {p} with rice and black beans', 'Rice', 'rice'), F('fa', '{s} {p} with corn farofa', 'Toasted cornmeal (corn farofa)', 'potato'),
      F('yu', '{s} {p} with crispy smashed potatoes', 'Baby potatoes', 'potato'), F('sp', '{s} {p} with sweet potato', 'Sweet potato', 'potato'),
      F('bw', '{s} {p} rice bowl', 'Rice', 'rice'), F('tc', '{s} {p} wrap', 'Large tortilla', 'grain'),
    ],
    proteins: keys('ch ct st po sh co ti be cs'),
    sauces: [
      S('cu', 'Churrasco-style', 'Coarse salt, garlic, lime'), S('mq', 'Moqueca-style', 'Light coconut, tomato, peppers, lime'),
      S('vi', 'Vinagrete', 'Tomato-onion-vinegar salsa'), S('gl', 'Garlic-lime', 'Garlic and lime'),
      S('ml', 'Hot pepper-lime', 'Hot chili, lime'), S('cl', 'Coconut-lime', 'Light coconut milk, lime, cilantro'),
    ],
    fats: keys('cm oo av bn'),
    veg: ['Swiss chard', 'Tomato', 'Onion', 'Peppers', 'Cabbage', 'Squash', 'Hearts of palm', 'Carrots', 'Lettuce', 'Kale', 'Cilantro', 'Green beans', 'Zucchini', 'Cucumber'],
  },
  {
    k: 'cb', label: 'Caribbean',
    formats: [
      F('rp', '{s} {p} with rice and peas', 'Rice and kidney beans', 'rice'), F('pl', '{s} {p} with baked plantains', 'Plantain', 'potato'),
      F('bw', '{s} {p} rice bowl', 'Rice', 'rice'), F('rw', '{s} {p} roti wrap', 'Roti', 'bread'),
      F('yu', '{s} {p} with crispy smashed potatoes', 'Baby potatoes', 'potato'), F('sp', '{s} {p} with sweet potato', 'Sweet potato', 'potato'),
      F('cr', '{s} {p} with coconut rice', 'Rice', 'rice'),
    ],
    proteins: keys('ch ct po sh co ti mm be to'),
    sauces: [
      S('je', 'Jerk', 'Jerk seasoning, lime'), S('mo', 'Mojo', 'Cuban mojo: orange, lime, garlic'),
      S('cu', 'Curry', 'Trinidad curry'), S('bs', 'Brown-stew', 'Light brown-stew sauce'),
      S('es', 'Escovitch', 'Pickled pepper and onion vinegar'), S('ph', 'Pineapple-habanero', 'Pineapple-habanero salsa'),
      S('so', 'Sofrito', 'Sofrito, oregano'), S('lg', 'Lime-garlic', 'Lime, garlic, thyme'),
      S('ad', 'Adobo', 'Garlic, oregano, cumin and turmeric'), S('ml', 'Mango-lime', 'Mango-lime salsa'),
    ],
    fats: keys('av cm cf oo'),
    veg: ['Peppers', 'Onion', 'Spinach', 'Cabbage', 'Carrots', 'Tomato', 'Green beans', 'Corn', 'Zucchini', 'Mango salsa', 'Pineapple salsa', 'Red onion', 'Lettuce', 'Scallions'],
  },
  {
    k: 'cj', label: 'Cajun and Southern',
    formats: [
      F('ri', '{s} {p} and rice', 'Rice', 'rice'), F('gr', '{s} {p} and grits', 'Polenta or corn grits', 'corn'),
      F('cb', '{s} {p} with cornbread', 'Cornbread', 'corn'), F('rp', '{s} {p} with red potatoes', 'Red potatoes', 'potato'),
      F('sp', '{s} {p} with sweet potato', 'Sweet potato', 'potato'), F('pb', "{s} {p} po'boy", 'Sub roll', 'bread'),
      F('pa', '{s} {p} pasta', 'Penne', 'pasta'), F('ja', '{s} {p} jambalaya-style rice', 'Rice', 'rice'),
    ],
    proteins: keys('ch ct sh co ti cs ts po tk'),
    sauces: [
      S('bl', 'Blackened', 'Blackening spices'), S('ca', 'Cajun', 'Cajun seasoning, lemon'),
      S('cr', 'Creole tomato', 'Creole tomato sauce'), S('lb', 'Lemon-butter', 'Light lemon-butter sauce'),
      S('hh', 'Hot honey', 'A drizzle of hot honey'), S('bb', 'Barbecue', 'Barbecue sauce (light)'),
      S('re', 'Rémoulade', 'Light rémoulade'), S('gh', 'Garlic-herb', 'Garlic, parsley, thyme'),
      S('gu', 'Gumbo-style', 'Cajun spices, peppers, celery'), S('mv', 'Mustard-vinegar', 'Carolina-style mustard-vinegar sauce'),
    ],
    fats: keys('bu oo cd pk'),
    veg: ['Corn', 'Swiss chard', 'Peppers', 'Onion', 'Celery', 'Green beans', 'Tomato', 'Kale', 'Cabbage', 'Zucchini', 'Brussels sprouts', 'Cucumber', 'Scallions', 'Spinach'],
  },
  {
    k: 'us', label: 'American',
    formats: [
      F('bu', '{s} {p} burger', 'Whole-wheat bun', 'bread'), F('sw', '{s} {p} sandwich', 'Whole-grain bread', 'bread'),
      F('sp', '{s} {p} sheet-pan with potatoes', 'Potatoes', 'potato'), F('pa', '{s} {p} with pasta', 'Pasta', 'pasta'),
      F('bp', '{s} {p} with baked potato', 'Baked potato', 'potato'), F('wr', '{s} {p} wrap', 'Large tortilla', 'tortilla'),
      F('rb', '{s} {p} rice bowl', 'Rice', 'rice'), F('fl', '{s} {p} flatbread', 'Flatbread', 'bread'),
    ],
    proteins: keys('ch tk be st bi po sa co tu cs'),
    sauces: [
      S('bb', 'BBQ', 'Barbecue sauce (light)'), S('bu', 'Buffalo', 'Buffalo hot sauce'),
      S('hm', 'Honey-mustard', 'Mustard with a little honey'), S('rh', 'Ranch-herb', 'Yogurt ranch with dill and chives'),
      S('cm', 'Chipotle-maple', 'Chipotle and a little maple syrup'), S('sm', 'Smoky', 'Smoked paprika, garlic, onion'),
      S('nh', 'Nashville hot', 'Light Nashville hot spice'), S('lp', 'Lemon-pepper', 'Lemon zest, black pepper'),
      S('ac', 'Apple-cider', 'Apple cider vinegar glaze'), S('mt', 'Montreal steak-spiced', 'Montreal steak spice'),
    ],
    fats: keys('cd av bu bc oo my'),
    veg: ['Lettuce', 'Tomato', 'Pickles', 'Red onion', 'Coleslaw mix', 'Broccoli', 'Green beans', 'Asparagus', 'Brussels sprouts', 'Carrots', 'Celery', 'Spinach', 'Mushrooms', 'Peppers', 'Kale'],
  },
  {
    k: 'ph', label: 'Filipino',
    formats: [
      F('gr', '{s} {p} with garlic rice', 'Garlic fried rice', 'rice'), F('rb', '{s} {p} rice bowl', 'Rice', 'rice'),
      F('pn', '{s} {p} pancit', 'Rice noodles or egg noodles', 'noodles'), F('si', '{s} {p} silog plate', 'Garlic rice (plus a fried egg)', 'rice'),
      F('sr', '{s} {p} soup with rice', 'Rice', 'rice'), F('lu', '{s} {p} lumpia-style wraps', 'Spring roll wrappers', 'bread'),
    ],
    proteins: keys('ch ct po gp be sh ti co sq to'),
    sauces: [
      S('ad', 'Adobo', 'Soy, vinegar, garlic, bay'), S('cs', 'Lime-soy', 'Lime, soy'),
      S('sn', 'Sinigang-style', 'Sour lime and tomato broth'), S('me', 'Mechado-style', 'Tomato-soy braise'),
      S('in', 'Inasal-style', 'Lime, lemongrass, paprika'), S('bi', 'Bistek-style', 'Soy, lemon, onions'),
      S('sg', 'Sweet chili-garlic', 'Sweet chili and garlic'), S('gg', 'Ginger-garlic', 'Tinola-style ginger and garlic'),
      S('kk', 'Kare-kare-style', 'Light peanut sauce'),
    ],
    fats: keys('pe cm ao'),
    veg: ['Bok choy', 'Green beans', 'Cabbage', 'Carrot', 'Onion', 'Tomato', 'Eggplant', 'Spinach', 'Zucchini', 'Bean sprouts', 'Snow peas', 'Kale', 'Peppers', 'Radish'],
  },
  {
    k: 'id', label: 'Indonesian and Malaysian',
    formats: [
      F('ng', '{s} {p} nasi goreng', 'Day-old rice', 'rice'), F('mg', '{s} {p} mie goreng', 'Egg noodles', 'noodles'),
      F('sr', '{s} {p} with steamed rice', 'Rice', 'rice'), F('ns', '{s} {p} noodle soup', 'Rice noodles', 'noodles'),
      F('kt', '{s} {p} with turmeric rice', 'Turmeric rice', 'rice'), F('gg', '{s} {p} gado-gado plate', 'Baby potatoes', 'potato'),
    ],
    proteins: keys('ch ct be sh sq to te eg co'),
    sauces: [
      S('sa', 'Satay', 'Light peanut satay sauce'), S('re', 'Rendang-style', 'Rendang spices (light coconut)'),
      S('sb', 'Sambal', 'Sambal oelek, lime'), S('km', 'Sweet soy', 'Soy and brown sugar, garlic, chili'),
      S('la', 'Laksa-style', 'Red curry and curry powder, light coconut'), S('lt', 'Lemongrass-turmeric', 'Lemongrass, turmeric, ginger'),
      S('ba', 'Balado', 'Chili-tomato balado'), S('rr', 'Rica-rica', 'Chili, lime, ginger'),
      S('so', 'Soto-style', 'Turmeric broth, lime'),
    ],
    fats: keys('pe cm cf ca'),
    veg: ['Bean sprouts', 'Cabbage', 'Green beans', 'Cucumber', 'Carrot', 'Bok choy', 'Spinach', 'Shallots', 'Peppers', 'Snow peas', 'Tomato', 'Eggplant', 'Lettuce', 'Scallions'],
  },
  {
    k: 'hw', label: 'Hawaiian',
    formats: [
      F('pk', '{s} {p} poke bowl', 'Sushi rice', 'rice'), F('pl', '{s} {p} plate lunch', 'Rice', 'rice'),
      F('os', '{s} {p} with roasted sweet potato', 'Sweet potato', 'potato'), F('sm', '{s} {p} saimin-style noodle soup', 'Wheat noodles', 'noodles'),
      F('sl', '{s} {p} sliders', 'Small sweet rolls', 'bread'), F('qp', '{s} {p} quinoa poke bowl', 'Quinoa', 'grain'),
    ],
    proteins: keys('tu sa sh ch po to sc mm'),
    sauces: [
      S('sg', 'Shoyu-ginger', 'Shoyu, ginger, scallion'), S('sm', 'Spicy-mayo', 'Light sriracha mayo'),
      S('hh', 'Huli-huli', 'Huli-huli glaze (light)'), S('ka', 'Kalua-style', 'Smoked paprika and salt, slow-cooked'),
      S('tp', 'Teriyaki-pineapple', 'Light teriyaki, pineapple'), S('wl', 'Wasabi-lime', 'Wasabi, lime, soy'),
      S('pg', 'Pineapple-ginger', 'Pineapple, ginger, chili'), S('pf', 'Mango glaze', 'Mango glaze (light)'),
      S('se', 'Sesame-shoyu', 'Shoyu, sesame, a little honey'),
    ],
    fats: keys('av md so ss my'),
    veg: ['Cucumber', 'Edamame', 'Cherry tomatoes', 'Pineapple', 'Mango', 'Red onion', 'Scallions', 'Cabbage', 'Carrot', 'Radish', 'Pickled ginger', 'Bok choy', 'Kale', 'Bean sprouts'],
  },
  {
    k: 'pr', label: 'Persian',
    formats: [
      F('sr', '{s} {p} with saffron rice', 'Basmati rice', 'rice'), F('lv', '{s} {p} with lavash', 'Lavash or a large wrap', 'bread'),
      F('hr', '{s} {p} with herbed rice', 'Sabzi polo-style rice', 'rice'), F('tk', '{s} {p} with crispy tahdig rice', 'Rice', 'rice'),
      F('sp', '{s} {p} with saffron potatoes', 'Potatoes', 'potato'), F('br', '{s} {p} with flatbread', 'Naan or flatbread', 'bread'),
    ],
    proteins: keys('ch ct la be st co sa sh tk eg'),
    sauces: [
      S('ko', 'Koobideh-spiced', 'Onion, lemon zest, black pepper'), S('sl', 'Saffron-lemon', 'Joojeh-style saffron, lemon, yogurt'),
      S('gs', 'Herb-and-lime', 'Ghormeh sabzi-style herbs, lime'), S('fs', 'Pomegranate-walnut', 'Fesenjan-style pomegranate juice and walnut (light)'),
      S('zr', 'Cranberry-saffron', 'Dried cranberries, saffron'), S('ad', 'Advieh-style', 'Cinnamon, cardamom, cumin'),
      S('dl', 'Lime-turmeric', 'Lime, turmeric'), S('cy', 'Cucumber-yogurt', 'Mast-o-khiar: cucumber yogurt, mint'),
    ],
    fats: keys('wa pi oo al'),
    veg: ['Fresh herbs', 'Cucumber', 'Tomato', 'Onion', 'Radish', 'Spinach', 'Eggplant', 'Zucchini', 'Green beans', 'Leeks', 'Lettuce', 'Shallots', 'Peppers'],
  },
  {
    k: 'et', label: 'Ethiopian',
    formats: [
      F('in', '{s} {p} with flatbread', 'Naan or flatbread', 'bread'), F('ri', '{s} {p} with rice', 'Rice', 'rice'),
      F('po', '{s} {p} with potatoes', 'Potatoes', 'potato'), F('ba', '{s} {p} with barley', 'Barley', 'grain'),
    ],
    proteins: keys('ch ct be la st to eg co'),
    sauces: [
      S('be', 'Berbere-style', 'Berbere-style spice mix (paprika, cayenne, warm spices), garlic, ginger'), S('mi', 'Mitmita-style', 'Cayenne and cardamom (hot)'),
      S('aw', 'Awaze-style', 'Berbere-style spice paste'), S('ti', 'Tibs-style', 'Rosemary, onion, jalapeño'),
      S('al', 'Alicha', 'Mild turmeric and ginger'), S('wa', 'Wat-style', 'Slow-cooked onion and berbere'),
    ],
    fats: keys('nk gh oo'),
    veg: ['Swiss chard', 'Cabbage', 'Carrots', 'Onion', 'Tomato', 'Jalapeño', 'Green beans', 'Spinach', 'Peppers', 'Kale', 'Beets', 'Lettuce'],
  },
  {
    k: 'de', label: 'German',
    formats: [
      F('sp', '{s} {p} with spätzle', 'Spätzle', 'pasta'), F('ks', '{s} {p} with warm potato salad', 'Baby potatoes', 'potato'),
      F('rk', '{s} {p} with red cabbage and boiled potatoes', 'Boiled potatoes', 'potato'), F('rb', '{s} {p} on rye bread', 'Rye bread', 'bread'),
      F('nu', '{s} {p} with buttered egg noodles', 'Egg noodles', 'noodles'), F('pu', '{s} {p} with mashed potatoes', 'Mashed potatoes', 'potato'),
      F('pr', '{s} {p} on a pretzel roll', 'Pretzel roll', 'bread'),
    ],
    proteins: keys('pc po ch ct be tk cs ts tr co'),
    sauces: [
      S('sm', 'Mustard', 'Grainy mustard and a little honey'), S('ja', 'Jäger-style', 'Mushroom and onion gravy'),
      S('pa', 'Paprika', 'Sweet paprika and pepper sauce'), S('kr', 'Caraway', 'Caraway, garlic and marjoram'),
      S('ap', 'Apple-onion', 'Apples and onions cooked down with thyme'), S('dl', 'Dill-yogurt', 'Dill, yogurt, a little mustard'),
      S('ho', 'Horseradish', 'Horseradish-yogurt sauce'),
    ],
    fats: keys('bu oo cr gy wa'),
    veg: ['Red cabbage', 'Sauerkraut', 'Green beans', 'Carrots', 'Cucumber', 'Radishes', 'Mushrooms', 'Brussels sprouts', 'Leeks', 'Kohlrabi', 'Asparagus', 'Onions', 'Beets', 'Cabbage', 'Pickles'],
  },
  {
    k: 'gb', label: 'British and Irish',
    formats: [
      F('rp', '{s} {p} with roast potatoes', 'Roasted potatoes', 'potato'), F('ch', '{s} {p} with champ', 'Mashed potatoes (with scallions)', 'potato'),
      F('ba', '{s} {p} with pearl barley', 'Barley', 'grain'), F('jp', '{s} {p} with a jacket potato', 'Baked potato', 'potato'),
      F('cb', '{s} {p} with crusty bread', 'Crusty bread', 'bread'), F('st', '{s} {p} stew', 'Potatoes', 'potato'),
      F('cp', '{s} {p} with oven chips', 'Potato wedges', 'potato'),
    ],
    proteins: keys('ch be la po co ha sa ts pc tk'),
    sauces: [
      S('gr', 'Onion gravy', 'Slow-cooked onion gravy'), S('mm', 'Mint sauce', 'Fresh mint, vinegar, a little sugar'),
      S('pa', 'Parsley sauce', 'Light parsley white sauce'), S('ta', 'Tartare', 'Light tartare: yogurt, capers, pickles'),
      S('wo', 'Worcestershire', 'Worcestershire, mustard, thyme'), S('cu', 'Curry-house', 'Mild curry sauce'),
      S('so', 'Stout', 'Stout and onion gravy'), S('ho', 'Horseradish', 'Horseradish-yogurt cream'),
    ],
    fats: keys('bu cd oo wa'),
    veg: ['Peas', 'Carrots', 'Cabbage', 'Leeks', 'Brussels sprouts', 'Green beans', 'Parsnips', 'Kale', 'Broccoli', 'Mushrooms', 'Onions', 'Watercress', 'Celery', 'Turnips'],
  },
  {
    k: 'ee', label: 'Eastern European',
    formats: [
      F('bu', '{s} {p} with buckwheat', 'Buckwheat (kasha)', 'grain'), F('pi', '{s} {p} with pierogi', 'Potato pierogi', 'pasta'),
      F('nu', '{s} {p} with egg noodles', 'Egg noodles', 'noodles'), F('dp', '{s} {p} with dill potatoes', 'Baby potatoes', 'potato'),
      F('bo', '{s} {p} borscht', 'Rye bread', 'bread'), F('ba', '{s} {p} with barley', 'Barley', 'grain'),
    ],
    proteins: keys('po pc ch ct be tk cs tr sa co'),
    sauces: [
      S('pa', 'Paprika', 'Sweet paprika, onion and yogurt'), S('di', 'Dill-garlic', 'Dill, garlic and yogurt'),
      S('mu', 'Mushroom-sour cream', 'Mushrooms in a light sour cream sauce'), S('bt', 'Beet-horseradish', 'Grated beet and horseradish relish'),
      S('ad', 'Adjika-style', 'Red pepper, garlic and herb paste'), S('ga', 'Garlic-marjoram', 'Garlic, marjoram, caraway'),
      S('le', 'Lecsó-style', 'Stewed peppers, tomato and paprika'),
    ],
    fats: keys('bu sf oo cr wa'),
    veg: ['Beets', 'Cabbage', 'Sauerkraut', 'Cucumber', 'Pickles', 'Carrots', 'Dill', 'Mushrooms', 'Radishes', 'Peppers', 'Tomato', 'Onions', 'Green beans', 'Kale', 'Celery'],
  },
  {
    k: 'nd', label: 'Nordic',
    formats: [
      F('rb', '{s} {p} on rye crispbread', 'Rye crispbread', 'bread'), F('np', '{s} {p} with new potatoes', 'Baby potatoes', 'potato'),
      F('ba', '{s} {p} with barley', 'Barley', 'grain'), F('sm', '{s} {p} smørrebrød', 'Rye bread', 'bread'),
      F('rm', '{s} {p} with root mash', 'Mashed potatoes', 'potato'), F('so', '{s} {p} soup', 'Rye bread', 'bread'),
    ],
    proteins: keys('sa ss tr co ha ch po pc be sh'),
    sauces: [
      S('dm', 'Dill-mustard', 'Sweet dill-mustard sauce'), S('hr', 'Horseradish-lemon', 'Horseradish, lemon, chives'),
      S('lg', 'Lingonberry-style', 'Cranberry sauce, a pinch of allspice'), S('cu', 'Pickled cucumber', 'Quick pickled cucumber and dill'),
      S('bd', 'Lemon-dill-caper', 'Lemon, dill and capers'), S('ju', 'Thyme-pepper', 'Thyme, rosemary and black pepper'),
    ],
    fats: keys('bu oo sf al my'),
    veg: ['Cucumber', 'Beets', 'Radishes', 'Dill', 'Cabbage', 'Carrots', 'Peas', 'Asparagus', 'Fennel', 'Leeks', 'Kale', 'Mixed greens', 'Pickled red onion', 'Celery'],
  },
  {
    k: 'tw', label: 'Taiwanese',
    formats: [
      F('rb', '{s} {p} rice bowl', 'Jasmine rice', 'rice'), F('ns', '{s} {p} noodle soup', 'Wheat noodles', 'noodles'),
      F('gb', '{s} {p} gua bao', 'Steamed bao buns', 'bread'), F('sf', '{s} {p} stir-fry with rice', 'Rice', 'rice'),
      F('dn', '{s} {p} with sesame noodles', 'Wheat noodles', 'noodles'), F('co', '{s} {p} congee', 'Rice, cooked into congee', 'rice'),
      F('sw', '{s} {p} with roasted sweet potato', 'Sweet potato', 'potato'),
    ],
    proteins: keys('po gp ch ct be to sh sq eg co'),
    sauces: [
      S('tc', 'Three-cup', 'Soy, mirin, ginger, garlic, basil'), S('lr', 'Soy-braised', 'Soy, five-spice and shallot braise'),
      S('sp', 'Salt-and-pepper', 'White pepper, five-spice, crisp basil'), S('ga', 'Garlic-soy paste', 'Thickened soy, garlic, a little sugar'),
      S('pm', 'Pickled cucumber-chili', 'Quick pickled cucumber and chili'), S('sh', 'Sha cha-style', 'Savoury barbecue sauce (hoisin, peanut, fish sauce)'),
    ],
    fats: keys('so ss pe cc'),
    veg: ['Bok choy', 'Cabbage', 'Scallions', 'Shiitake', 'Bean sprouts', 'Spinach', 'Cucumber', 'Pickled cucumber', 'Carrot', 'Peppers', 'Basil', 'Napa cabbage', 'Snow peas', 'Daikon'],
  },
  {
    k: 'ar', label: 'Argentinian',
    formats: [
      F('rp', '{s} {p} with roast potatoes', 'Roasted potatoes', 'potato'), F('ch', '{s} {p} choripán-style sandwich', 'Crusty roll', 'bread'),
      F('sw', '{s} {p} with roasted sweet potato', 'Sweet potato', 'potato'), F('ri', '{s} {p} with rice', 'Rice', 'rice'),
      F('po', '{s} {p} with polenta', 'Polenta', 'corn'), F('cb', '{s} {p} with crusty bread and salad', 'Crusty bread', 'bread'),
      F('lo', '{s} {p} locro-style stew', 'Corn kernels', 'corn'),
    ],
    proteins: keys('st be ch ct cs po pc la sa tr'),
    sauces: [
      S('ch', 'Chimichurri', 'Parsley, oregano, garlic, red wine vinegar'), S('cr', 'Salsa criolla', 'Tomato, onion and pepper salsa'),
      S('rc', 'Red chimichurri', 'Smoked paprika and garlic chimichurri'), S('go', 'Garlic-oregano', 'Garlic, oregano, chili flakes'),
      S('ma', 'Malbec-onion', 'Red wine and onion'), S('lh', 'Lemon-herb', 'Lemon, garlic, parsley'),
    ],
    fats: keys('oo av mc pn'),
    veg: ['Tomato', 'Red onion', 'Peppers', 'Lettuce', 'Mixed greens', 'Zucchini', 'Eggplant', 'Butternut squash', 'Arugula', 'Green beans', 'Onions', 'Carrots', 'Cucumber'],
  },
  {
    k: 'cv', label: 'Colombian and Venezuelan',
    formats: [
      F('ar', '{s} {p} arepas', 'Arepas (corn cakes)', 'corn'), F('bj', '{s} {p} bandeja bowl', 'Rice and kidney beans', 'rice'),
      F('pa', '{s} {p} with patacones', 'Plantain', 'potato'), F('yu', '{s} {p} with roasted baby potatoes', 'Baby potatoes', 'potato'),
      F('aj', '{s} {p} ajiaco-style soup', 'Potatoes', 'potato'), F('pb', '{s} {p} with rice and black beans', 'Rice', 'rice'),
    ],
    proteins: keys('be st ch ct po pc sh ti co eg'),
    sauces: [
      S('ha', 'Hogao', 'Tomato-scallion hogao'), S('aj', 'Ají picante', 'Cilantro, scallion, vinegar, chili'),
      S('gu', 'Guasacaca', 'Avocado-herb guasacaca'), S('cg', 'Cumin-garlic', 'Cumin, garlic, paprika'),
      S('ro', 'Salsa rosada', 'Light pink sauce'), S('pl', 'Panela-lime', 'Brown sugar (panela-style), lime and garlic glaze'),
    ],
    fats: keys('av qf oo cd'),
    veg: ['Tomato', 'Onion', 'Scallions', 'Cilantro', 'Lettuce', 'Cabbage', 'Carrots', 'Peppers', 'Cucumber', 'Green beans', 'Pickled red onion', 'Red onion', 'Spinach'],
  },
  {
    k: 'wa', label: 'West African',
    formats: [
      F('jr', '{s} {p} jollof rice', 'Tomato rice', 'rice'), F('pl', '{s} {p} with plantain', 'Plantain', 'potato'),
      F('ya', '{s} {p} with roasted sweet potato', 'Sweet potato', 'potato'), F('cs', '{s} {p} with couscous', 'Couscous', 'grain'),
      F('cr', '{s} {p} with coconut rice', 'Coconut rice', 'rice'), F('st', '{s} {p} stew with rice', 'Rice', 'rice'),
    ],
    proteins: keys('ch ct be st la ti co sh eg to'),
    sauces: [
      S('pn', 'Peanut', 'Groundnut stew sauce'), S('su', 'Suya-spiced', 'Suya spice: peanut, ginger, chili'),
      S('ye', 'Yassa', 'Lemon, onion and mustard'), S('tp', 'Tomato-pepper', 'Tomato, red pepper and hot chili stew'),
      S('sh', 'Shito-style', 'Chili crisp, Ghana shito-style'), S('kp', 'Ginger-chili', 'Ginger, chili and nutmeg'),
    ],
    fats: keys('pe pb oo cm'),
    veg: ['Spinach', 'Tomato', 'Onion', 'Peppers', 'Cabbage', 'Zucchini', 'Carrots', 'Eggplant', 'Kale', 'Green beans', 'Swiss chard', 'Cucumber', 'Red onion'],
  },
  {
    k: 'lk', label: 'Sri Lankan',
    formats: [
      F('rc', '{s} {p} rice and curry', 'Rice', 'rice'), F('ko', '{s} {p} kottu', 'Whole-wheat roti', 'bread'),
      F('sh', '{s} {p} with string hoppers', 'Rice vermicelli', 'noodles'), F('yr', '{s} {p} with yellow rice', 'Turmeric rice', 'rice'),
      F('sw', '{s} {p} with sweet potato', 'Sweet potato', 'potato'), F('ro', '{s} {p} with roti', 'Roti', 'bread'),
    ],
    proteins: keys('ch ct sh co ti tu be eg to pa'),
    sauces: [
      S('bl', 'Black curry', 'Roasted-spice black curry'), S('dv', 'Devilled', 'Sweet, sour and hot devilled sauce'),
      S('ps', 'Pol sambol', 'Coconut, chili and lime sambol'), S('ky', 'Coconut-turmeric', 'Mild coconut and turmeric curry'),
      S('lm', 'Lunu miris', 'Chili, onion and lime relish'), S('pp', 'Black pepper', 'Black pepper curry'),
    ],
    fats: keys('cm cf ca ps'),
    veg: ['Green beans', 'Cabbage', 'Carrots', 'Spinach', 'Eggplant', 'Zucchini', 'Tomato', 'Red onion', 'Cucumber', 'Leeks', 'Kale', 'Beets', 'Butternut squash'],
  },
  {
    k: 'qc', label: 'Québécois',
    formats: [
      F('pc', "{s} {p} shepherd's pie (pâté chinois)", 'Mashed potatoes', 'potato'), F('rp', '{s} {p} with roasted potatoes', 'Potatoes', 'potato'),
      F('wr', '{s} {p} with wild rice', 'Wild rice', 'rice'), F('ga', '{s} {p} buckwheat galette', 'Buckwheat crêpe', 'grain'),
      F('sp', '{s} {p} with roasted sweet potato', 'Sweet potato', 'potato'), F('st', '{s} {p} ragoût-style stew', 'Baby potatoes', 'potato'),
      F('sw', '{s} {p} sandwich on a toasted bun', 'Whole-wheat bun', 'bread'), F('gm', '{s} {p} with garlic mashed potatoes', 'Mashed potatoes', 'potato'),
    ],
    proteins: keys('ch ct po pc tk be bi ts sa tr co eg'),
    sauces: [
      S('mm', 'Maple-mustard', 'Maple syrup and Dijon'), S('tp', 'Tourtière-spiced', 'Cinnamon, clove and savory, like tourtière'),
      S('rt', 'Rotisserie-style', 'Rotisserie-style BBQ gravy'), S('ci', 'Apple cider', 'Apple cider, shallot, a little cream'),
      S('bl', 'Blueberry-maple', 'Blueberries, maple, a little balsamic'), S('mo', 'Montreal-spiced', 'Montreal steak spice'),
      S('bo', 'Beer-onion', 'Blonde beer and onions, Dijon'), S('mc', 'Mushroom-cream', 'Mushrooms, shallot, a little cream'),
      S('mg', 'Maple-garlic', 'Maple, soy and garlic glaze'),
    ],
    fats: keys('bu cd cr wa pk oo'),
    veg: ['Corn', 'Carrots', 'Green beans', 'Peas', 'Cabbage', 'Brussels sprouts', 'Butternut squash', 'Beets', 'Parsnips', 'Turnips', 'Onions', 'Mushrooms', 'Coleslaw mix', 'Pickled beets', 'Celery'],
  },
  {
    k: 'hu', label: 'Hungarian',
    formats: [
      F('nk', '{s} {p} with nokedli-style egg noodles', 'Egg noodles', 'noodles'), F('pp', '{s} {p} with paprika potatoes', 'Potatoes', 'potato'),
      F('rc', '{s} {p} with rice', 'Rice', 'rice'), F('gs', '{s} {p} goulash-style soup', 'Potatoes', 'potato'),
      F('ls', '{s} {p} lecsó skillet with bread', 'Crusty bread', 'bread'), F('rb', '{s} {p} on rye bread', 'Rye bread', 'bread'),
      F('mp', '{s} {p} with mashed potatoes', 'Mashed potatoes', 'potato'),
    ],
    proteins: keys('ch ct po pc be tk cs ts eg co'),
    sauces: [
      S('pk', 'Paprikash', 'Paprika, pepper, a little sour cream'), S('gu', 'Goulash-spiced', 'Paprika, caraway, tomato'),
      S('le', 'Lecsó', 'Stewed peppers, onion and tomato'), S('sp', 'Smoky paprika-garlic', 'Smoked paprika, garlic, caraway'),
      S('sd', 'Sour cream-dill', 'Light sour cream, dill, lemon'), S('mj', 'Marjoram-garlic', 'Marjoram, garlic, a little vinegar'),
      S('hp', 'Hot paprika', 'Paprika with cayenne'), S('tk', 'Tokány-style', 'White wine, paprika and marjoram'),
    ],
    fats: keys('bu cr oo wa mz'),
    veg: ['Peppers', 'Onions', 'Tomato', 'Cabbage', 'Cucumber', 'Pickles', 'Carrots', 'Green beans', 'Zucchini', 'Mushrooms', 'Celery', 'Red onion', 'Peas', 'Kohlrabi'],
  },
  {
    k: 'ge', label: 'Georgian',
    formats: [
      F('kh', '{s} {p} with khachapuri-style flatbread', 'Flatbread', 'bread'), F('hr', '{s} {p} with herbed rice', 'Rice', 'rice'),
      F('po', '{s} {p} with roasted potatoes', 'Potatoes', 'potato'), F('gh', '{s} {p} with polenta (ghomi)', 'Polenta', 'corn'),
      F('mt', '{s} {p} skewers (mtsvadi) with lavash', 'Lavash', 'bread'), F('ck', '{s} {p} chakapuli-style stew', 'Baby potatoes', 'potato'),
    ],
    proteins: keys('ch ct po pc la be tk tr sa eg to'),
    sauces: [
      S('bz', 'Walnut-garlic', 'Bazhe: walnut, garlic, coriander'), S('tk', 'Tkemali-style', 'Plum, garlic and cilantro sauce'),
      S('aj', 'Adjika', 'Red pepper, chili, coriander and cilantro'), S('ks', 'Khmeli suneli-spiced', 'Coriander, marjoram, dill and paprika'),
      S('ck', 'Tarragon-wine', 'Tarragon, scallions, white wine (chakapuli)'), S('sk', 'Garlic-milk', 'Shkmeruli-style garlic and milk sauce'),
      S('gh', 'Green herb', 'Cilantro, parsley, dill, garlic and lemon'),
    ],
    fats: keys('wa mz fe oo bu'),
    veg: ['Tomato', 'Cucumber', 'Red onion', 'Cilantro', 'Eggplant', 'Spinach', 'Green beans', 'Peppers', 'Beets', 'Cabbage', 'Radish', 'Dill', 'Leeks', 'Parsley'],
  },
  {
    k: 'bk', label: 'Balkan',
    formats: [
      F('lp', '{s} {p} lepinja sandwich', 'Pita', 'bread'), F('pt', '{s} {p} with roasted potatoes', 'Potatoes', 'potato'),
      F('rc', '{s} {p} with rice', 'Rice', 'rice'), F('sk', '{s} {p} skewers with flatbread', 'Flatbread', 'bread'),
      F('dv', '{s} {p} đuveč-style rice bake', 'Rice', 'rice'), F('mp', '{s} {p} with mashed potatoes', 'Mashed potatoes', 'potato'),
    ],
    proteins: keys('be gp la ch ct po pc tk eg tr'),
    sauces: [
      S('ce', 'Ćevapi-spiced', 'Paprika, garlic and black pepper'), S('av', 'Ajvar-style', 'Roasted red pepper relish'),
      S('kj', 'Kajmak-style', 'Creamy cheese spread'), S('sh', 'Shopska-style', 'Chopped tomato, cucumber and pepper'),
      S('pp', 'Paprika-pepper', 'Peppers stewed with paprika and tomato'), S('ta', 'Tarator-style', 'Yogurt, cucumber, garlic and dill'),
      S('pl', 'Pljeskavica-spiced', 'Onion, paprika and garlic'), S('lo', 'Lemon-oregano', 'Lemon, oregano and garlic'),
    ],
    fats: keys('fe cr oo ol wa'),
    veg: ['Tomato', 'Cucumber', 'Peppers', 'Red onion', 'Cabbage', 'Eggplant', 'Zucchini', 'Green beans', 'Onions', 'Lettuce', 'Pickled peppers', 'Carrots', 'Spinach', 'Parsley'],
  },
  {
    k: 'bn', label: 'Belgian and Dutch',
    formats: [
      F('ff', '{s} {p} with oven fries', 'Potato wedges', 'potato'), F('st', '{s} {p} with stoemp (vegetable mash)', 'Mashed potatoes', 'potato'),
      F('ca', '{s} {p} carbonnade-style stew', 'Baby potatoes', 'potato'), F('rb', '{s} {p} on rye bread', 'Rye bread', 'bread'),
      F('hp', '{s} {p} with hutspot (carrot-potato mash)', 'Mashed potatoes', 'potato'), F('cr', '{s} {p} on a crusty roll', 'Crusty roll', 'bread'),
    ],
    proteins: keys('ch ct po pc be tk mu co sa sh tr eg cs'),
    sauces: [
      S('bs', 'Beer-braised', 'Brown ale, onion, mustard and thyme'), S('mu', 'Mustard-cream', 'Dijon and a little cream'),
      S('ws', 'White wine-shallot', 'White wine, shallots and parsley'), S('an', 'Andalouse', 'Light mayo with tomato and roasted pepper'),
      S('sa', 'Samurai-style', 'Light mayo with sriracha'), S('lc', 'Leek-cream', 'Leeks, a little cream, nutmeg'),
      S('ck', 'Curry ketchup', 'Ketchup, curry powder, a little honey'), S('ag', 'Apple-mustard glaze', 'Apple sauce, honey and mustard'),
    ],
    fats: keys('bu gy my cr oo'),
    veg: ['Endive', 'Leeks', 'Carrots', 'Brussels sprouts', 'Red cabbage', 'Green beans', 'Onions', 'Celery', 'Mushrooms', 'Cucumber', 'Lettuce', 'Kale', 'Peas', 'Asparagus', 'Tomato'],
  },
  {
    k: 'kh', label: 'Cambodian',
    formats: [
      F('rc', '{s} {p} with jasmine rice', 'Jasmine rice', 'rice'), F('ns', '{s} {p} rice noodle salad', 'Rice vermicelli', 'noodles'),
      F('fr', '{s} {p} fried rice', 'Day-old jasmine rice', 'rice'), F('lw', '{s} {p} lettuce wraps with rice', 'Jasmine rice', 'rice'),
      F('kt', '{s} {p} kuy teav-style noodle soup', 'Rice noodles', 'noodles'), F('sf', '{s} {p} stir-fry with rice', 'Jasmine rice', 'rice'),
    ],
    proteins: keys('ch ct po gp be st sh sq co ti to eg'),
    sauces: [
      S('ll', 'Lok lak', 'Soy-oyster marinade, black pepper-lime dip'), S('am', 'Amok-style', 'Lemongrass-turmeric coconut curry'),
      S('kr', 'Kroeung lemongrass', 'Lemongrass, garlic, ginger and turmeric'), S('pg', 'Pepper-garlic', 'Black pepper, garlic, oyster sauce'),
      S('cg', 'Caramel-ginger', 'Light caramel, fish sauce and ginger'), S('tt', 'Tuk trey-style', 'Fish sauce-lime dipping sauce'),
      S('ss', 'Sour soup-style', 'Lime, tomato and lemongrass broth'), S('lb', 'Lime-basil', 'Lime, basil, mint and fish sauce'),
    ],
    fats: keys('pe cm ao cf so'),
    veg: ['Bean sprouts', 'Cucumber', 'Lettuce', 'Basil', 'Mint', 'Cilantro', 'Carrot', 'Cabbage', 'Green beans', 'Bok choy', 'Peppers', 'Tomato', 'Red onion', 'Snow peas', 'Scallions'],
  },
  {
    k: 'lo', label: 'Lao',
    formats: [
      F('lb', '{s} {p} larb bowl', 'Jasmine rice', 'rice'), F('kp', '{s} {p} khao poon-style noodle soup', 'Rice vermicelli', 'noodles'),
      F('jr', '{s} {p} with jasmine rice', 'Jasmine rice', 'rice'), F('lw', '{s} {p} lettuce wraps with noodles', 'Rice vermicelli', 'noodles'),
      F('nk', '{s} {p} crispy rice salad', 'Crisped rice', 'rice'), F('sk', '{s} {p} grilled skewers with rice', 'Jasmine rice', 'rice'),
    ],
    proteins: keys('ch ct po gp be tk st ti sh to eg'),
    sauces: [
      S('lb', 'Larb-style', 'Lime, fish sauce, toasted rice, mint'), S('jw', 'Jaew', 'Charred tomato and chili dip'),
      S('lg', 'Lemongrass-garlic', 'Lemongrass, garlic, oyster sauce'), S('dl', 'Dill-lemongrass', 'Dill and lemongrass broth'),
      S('gl', 'Ginger-lime', 'Ginger, lime and chili'), S('cl', 'Chili-lime-cilantro', 'Lime, garlic, chili and cilantro'),
    ],
    fats: keys('pe ao cm so ca'),
    veg: ['Mint', 'Cilantro', 'Dill', 'Scallions', 'Lettuce', 'Cucumber', 'Green beans', 'Cabbage', 'Carrot', 'Shallots', 'Bean sprouts', 'Cherry tomatoes', 'Eggplant', 'Basil'],
  },
  {
    k: 'bm', label: 'Burmese',
    formats: [
      F('kn', '{s} {p} coconut noodle soup', 'Egg noodles', 'noodles'), F('cr', '{s} {p} curry with rice', 'Rice', 'rice'),
      F('ns', '{s} {p} noodle salad', 'Rice noodles', 'noodles'), F('tr', '{s} {p} with turmeric rice', 'Turmeric rice', 'rice'),
      F('sh', '{s} {p} Shan-style noodles', 'Rice noodles', 'noodles'), F('fr', '{s} {p} fried rice', 'Day-old rice', 'rice'),
    ],
    proteins: keys('ch ct po gp be sh co ti to eg la'),
    sauces: [
      S('tc', 'Tomato curry', 'Tomato, garlic, ginger and paprika'), S('gl', 'Ginger salad-style', 'Ginger, lime, sesame and fish sauce'),
      S('tg', 'Turmeric-garlic', 'Turmeric, garlic and paprika'), S('ct', 'Coconut-turmeric', 'Light coconut curry'),
      S('cg', 'Chili-garlic', 'Chili crisp, soy, a little vinegar'), S('st', 'Shan tomato', 'Garlicky tomato and soy sauce'),
      S('lo', 'Lime-onion', 'Lime, red onion and cilantro'), S('ms', 'Masala-spiced', 'Garam masala, garlic and tomato'),
    ],
    fats: keys('pe cm ao ss so'),
    veg: ['Cabbage', 'Tomato', 'Cucumber', 'Red onion', 'Cilantro', 'Green beans', 'Carrot', 'Bean sprouts', 'Spinach', 'Eggplant', 'Peppers', 'Scallions', 'Mint', 'Zucchini', 'Lettuce'],
  },
  {
    k: 'np', label: 'Nepali and Tibetan',
    formats: [
      F('db', '{s} {p} dal bhat plate', 'Rice (plus a little dal)', 'rice'), F('tk', '{s} {p} thukpa-style noodle soup', 'Egg noodles', 'noodles'),
      F('cm', '{s} {p} chow mein', 'Egg noodles', 'noodles'), F('rt', '{s} {p} with roti', 'Roti', 'bread'),
      F('al', '{s} {p} with spiced potatoes (aloo)', 'Potatoes', 'potato'), F('br', '{s} {p} with basmati rice', 'Basmati rice', 'rice'),
    ],
    proteins: keys('ch ct la gp tk eg pa to po be'),
    sauces: [
      S('ac', 'Tomato-sesame achar', 'Charred tomato, sesame and cumin chutney'), S('se', 'Sekuwa-spiced', 'Yogurt, cumin, coriander, garlic and ginger'),
      S('jh', 'Jhol', 'Thin spiced tomato broth'), S('cs', 'Chili-soy', 'Soy, chili, garlic and ginger stir-fry sauce'),
      S('cu', 'Cumin-turmeric', 'Cumin, coriander, turmeric and tomato curry'), S('gg', 'Ginger-garlic', 'Ginger, garlic and soy'),
      S('lm', 'Lemon-mustard seed', 'Lemon, mustard seed and turmeric'),
    ],
    fats: keys('gh ss oo ca'),
    veg: ['Spinach', 'Cauliflower', 'Cabbage', 'Tomato', 'Peas', 'Green beans', 'Onion', 'Carrots', 'Radish', 'Cucumber', 'Cilantro', 'Scallions', 'Peppers', 'Mushrooms'],
  },
  {
    k: 'af', label: 'Afghan',
    formats: [
      F('kp', '{s} {p} with kabuli palaw', 'Basmati rice (with carrot and raisins)', 'rice'), F('nn', '{s} {p} with naan', 'Naan', 'bread'),
      F('ch', '{s} {p} with challow rice', 'Basmati rice', 'rice'), F('bl', '{s} {p} with bolani-style flatbread', 'Flatbread', 'bread'),
      F('po', '{s} {p} with spiced potatoes', 'Potatoes', 'potato'), F('ms', '{s} {p} with mashawa-style lentil rice', 'Rice and lentils', 'rice'),
    ],
    proteins: keys('ch ct la be tk eg to tr sa'),
    sauces: [
      S('ko', 'Korma', 'Onion, coriander, tomato and yogurt'), S('cs', 'Chutney sabz', 'Cilantro-chili chutney'),
      S('ym', 'Yogurt-mint', 'Yogurt, dried mint and garlic'), S('kb', 'Kebab-spiced', 'Yogurt, coriander, cumin and lemon'),
      S('sb', 'Spinach (sabzi)', 'Spinach cooked down with onion and coriander'), S('tc', 'Tomato-coriander', 'Tomato, pepper and coriander'),
      S('co', 'Cardamom-onion', 'Cardamom, cumin and onion'),
    ],
    fats: keys('al pi wa gh oo'),
    veg: ['Carrots', 'Spinach', 'Tomato', 'Cucumber', 'Red onion', 'Eggplant', 'Cauliflower', 'Green beans', 'Peppers', 'Radish', 'Cilantro', 'Mint', 'Zucchini', 'Lettuce'],
  },
  {
    k: 'uz', label: 'Central Asian',
    formats: [
      F('pv', '{s} {p} plov', 'Basmati rice (with carrots)', 'rice'), F('lg', '{s} {p} lagman noodles', 'Udon noodles', 'noodles'),
      F('sh', '{s} {p} shashlik with flatbread', 'Flatbread', 'bread'), F('po', '{s} {p} with roasted potatoes', 'Potatoes', 'potato'),
      F('ns', '{s} {p} noodle soup', 'Egg noodles', 'noodles'),
    ],
    proteins: keys('la be ch ct tk eg to tr'),
    sauces: [
      S('cg', 'Cumin-garlic', 'Cumin, garlic, black pepper and paprika'), S('lg', 'Lagman-style', 'Peppers, tomato, cumin and soy'),
      S('sh', 'Shashlik-style', 'Onion-vinegar marinade, cumin, pickled onion'), S('ac', 'Achichuk-style', 'Tomato, red onion and dill salad'),
      S('dy', 'Dill-yogurt', 'Yogurt, dill and garlic'), S('cc', 'Coriander-chili', 'Coriander, chili and lemon'),
      S('gv', 'Garlic-vinegar', 'Soy, rice vinegar, garlic and chili'),
    ],
    fats: keys('oo bu wa ss'),
    veg: ['Carrots', 'Onions', 'Tomato', 'Cucumber', 'Peppers', 'Red onion', 'Radish', 'Cabbage', 'Dill', 'Cilantro', 'Green beans', 'Eggplant', 'Zucchini', 'Butternut squash'],
  },
  {
    k: 'ey', label: 'Egyptian',
    formats: [
      F('ks', '{s} {p} with koshari', 'Rice and lentils (plus a little small pasta)', 'rice'), F('pt', '{s} {p} in a pita', 'Pita', 'bread'),
      F('vr', '{s} {p} with vermicelli rice', 'Rice with toasted vermicelli', 'rice'), F('po', '{s} {p} with roasted potatoes', 'Potatoes', 'potato'),
      F('mc', '{s} {p} macarona-style pasta bake', 'Penne', 'pasta'),
    ],
    proteins: keys('ch ct be la tk ti co sh eg'),
    sauces: [
      S('dk', 'Dukkah', 'Sesame, coriander and cumin crust'), S('kt', 'Koshari tomato', 'Garlicky tomato sauce with cumin and vinegar'),
      S('dq', "Garlic-vinegar (da'a)", 'Garlic, vinegar and cumin'), S('tg', 'Tahini-garlic', 'Tahini, lemon and garlic'),
      S('cc', 'Cumin-coriander', 'Cumin, coriander, garlic and lemon'), S('gh', 'Green herb', 'Parsley, cilantro, dill, garlic and lemon'),
      S('sy', 'Sayadeya-spiced', 'Cumin, turmeric and paprika with onions'),
    ],
    fats: keys('ta ss oo ol pn'),
    veg: ['Tomato', 'Cucumber', 'Red onion', 'Parsley', 'Lettuce', 'Eggplant', 'Zucchini', 'Peppers', 'Carrots', 'Cauliflower', 'Spinach', 'Arugula', 'Radish', 'Green beans'],
  },
  {
    k: 'za', label: 'South African',
    formats: [
      F('pp', '{s} {p} with pap (soft maize porridge)', 'Polenta', 'corn'), F('yr', '{s} {p} with yellow rice', 'Yellow rice', 'rice'),
      F('sp', '{s} {p} with sweet potato', 'Sweet potato', 'potato'), F('rp', '{s} {p} with roasted potatoes', 'Potatoes', 'potato'),
      F('bc', '{s} {p} braai plate with corn', 'Corn on the cob', 'corn'),
    ],
    proteins: keys('ch ct be st po pc la tk sh co sa eg'),
    sauces: [
      S('br', 'Braai-spiced', 'Coriander, paprika, garlic and a little sugar'), S('pp', 'Peri-peri', 'Chili, garlic, lemon and paprika'),
      S('ck', 'Chakalaka', 'Spiced pepper, carrot and tomato relish'), S('so', 'Sosatie', 'Curry, apricot jam and vinegar marinade'),
      S('tc', 'Tomato-chutney', 'Tomato, mango chutney and Worcestershire steak sauce'), S('cm', 'Cape Malay', 'Mild curry with cinnamon and a little apricot'),
      S('gh', 'Garlic-herb', 'Garlic, parsley, lemon and mustard'),
    ],
    fats: keys('av oo cd pe al'),
    veg: ['Peppers', 'Onions', 'Tomato', 'Carrots', 'Cabbage', 'Corn', 'Spinach', 'Butternut squash', 'Green beans', 'Cucumber', 'Lettuce', 'Beets', 'Red onion', 'Peas'],
  },
  {
    k: 'cu', label: 'Cuban',
    formats: [
      F('mo', '{s} {p} with moros (black beans and rice)', 'Rice', 'rice'), F('mp', '{s} {p} with mojo potatoes', 'Baby potatoes', 'potato'),
      F('to', '{s} {p} with tostones', 'Plantain', 'potato'), F('cs', '{s} {p} Cuban-style sandwich', 'Crusty roll', 'bread'),
      F('aa', '{s} {p} with arroz amarillo', 'Yellow rice', 'rice'), F('sp', '{s} {p} with sweet potato', 'Sweet potato', 'potato'),
    ],
    proteins: keys('po pc ch ct be st sh co ti tk eg'),
    sauces: [
      S('mj', 'Mojo', 'Orange, lime, garlic, cumin and oregano'), S('rv', 'Ropa vieja-style', 'Peppers and onions stewed in tomato'),
      S('pi', 'Picadillo-style', 'Tomato, olives, capers and raisins'), S('sf', 'Sofrito', 'Onion, pepper, garlic and tomato'),
      S('oc', 'Orange-cumin glaze', 'Orange, honey, garlic and cumin'), S('gm', 'Green mojo', 'Cilantro, garlic, lime and cumin'),
      S('co', 'Citrus-onion', 'Red onion in orange and lime'),
    ],
    fats: keys('av oo ol cd'),
    veg: ['Peppers', 'Onions', 'Tomato', 'Lettuce', 'Cabbage', 'Red onion', 'Green beans', 'Carrots', 'Cucumber', 'Pickles', 'Spinach', 'Zucchini', 'Corn', 'Cilantro'],
  },
  {
    k: 'cl', label: 'Chilean',
    formats: [
      F('pc', '{s} {p} pastel de choclo-style corn bake', 'Corn kernels', 'corn'), F('rc', '{s} {p} with rice', 'Rice', 'rice'),
      F('mp', '{s} {p} with mashed potatoes', 'Mashed potatoes', 'potato'), F('cz', '{s} {p} cazuela-style soup', 'Potatoes', 'potato'),
      F('ch', '{s} {p} chacarero-style sandwich', 'Whole-wheat bun', 'bread'), F('qn', '{s} {p} with quinoa', 'Quinoa', 'grain'),
    ],
    proteins: keys('be st ch ct po pc sa co sh mu tk eg'),
    sauces: [
      S('pb', 'Pebre', 'Cilantro, tomato, onion and chili salsa'), S('mk', 'Merkén-spiced', 'Smoked paprika, chili and coriander'),
      S('cp', 'Chancho en piedra-style', 'Crushed tomato-garlic salsa'), S('pp', 'Pil-pil', 'Garlic, chili flakes and lemon'),
      S('pn', 'Pino-spiced', 'Cumin, paprika, oregano and onion'), S('sv', 'Salsa verde chilena', 'Parsley, scallions and lemon'),
    ],
    fats: keys('av oo ol cd'),
    veg: ['Tomato', 'Onions', 'Lettuce', 'Corn', 'Green beans', 'Carrots', 'Peppers', 'Cilantro', 'Red onion', 'Butternut squash', 'Peas', 'Cabbage', 'Celery', 'Cucumber', 'Zucchini'],
  },
  {
    k: 'il', label: 'Israeli',
    formats: [
      F('pt', '{s} {p} pita', 'Pita', 'bread'), F('sk', '{s} {p} shakshuka-style skillet', 'Crusty bread', 'bread'),
      F('pc', '{s} {p} with Israeli couscous', 'Pearl couscous', 'grain'), F('rc', '{s} {p} with rice', 'Rice', 'rice'),
      F('lf', '{s} {p} laffa wrap', 'Lavash', 'bread'), F('po', '{s} {p} with roasted potatoes', 'Potatoes', 'potato'),
    ],
    proteins: keys('ch ct tk be la eg sa co ti to'),
    sauces: [
      S('zh', 'Zhoug', 'Cilantro-chili sauce with cumin'), S('am', 'Amba-style', 'Tangy mango sauce'),
      S('th', 'Tahini-herb', 'Tahini, lemon, parsley and garlic'), S('hw', 'Hawaij-spiced', 'Cumin, turmeric, pepper and cardamom'),
      S('sk', 'Shakshuka', 'Peppers and tomatoes with paprika and cumin'), S('cr', 'Chraime-style', 'Garlicky spiced tomato sauce'),
      S('is', 'Israeli salad', 'Diced cucumber, tomato and onion, lemon'),
    ],
    fats: keys('ta ol oo fe av pn'),
    veg: ['Cucumber', 'Tomato', 'Red onion', 'Parsley', 'Eggplant', 'Cabbage', 'Pickles', 'Peppers', 'Lettuce', 'Radish', 'Cauliflower', 'Arugula', 'Mint', 'Zucchini', 'Carrots'],
  },
  {
    k: 'bf', label: 'Breakfast for dinner',
    formats: [
      F('om', '{s} {p} omelette with toast', 'Toast', 'bread'), F('bw', '{s} {p} breakfast burrito', 'Tortilla', 'tortilla'),
      F('ha', '{s} {p} potato hash', 'Diced potatoes', 'potato'), F('fr', '{s} {p} frittata with sourdough', 'Sourdough', 'bread'),
      F('bb', '{s} {p} breakfast bowl', 'Roasted potatoes', 'potato'), F('pi', '{s} {p} skillet with pita', 'Pita', 'bread'),
      F('em', '{s} {p} on an English muffin', 'English muffin', 'bread'), F('bt', '{s} {p} breakfast tacos', 'Small tortillas', 'tortilla'),
      F('oa', '{s} {p} savoury oat bowl', 'Rolled oats', 'grain'),
    ],
    proteins: keys('eg ts ss ch cs tk to'),
    sauces: [
      S('sw', 'Southwest', 'Salsa, cumin, hot sauce'), S('me', 'Mediterranean', 'Tomato, oregano'),
      S('hb', 'Herb', 'Chives, dill, black pepper'), S('ev', 'Everything-bagel', 'Everything seasoning'),
      S('sk', 'Shakshuka-style', 'Spiced tomato and pepper sauce'), S('pe', 'Pesto', 'A spoonful of pesto'),
      S('hs', 'Hot-sauce', 'Your favourite hot sauce'), S('gc', 'Green chile', 'Roasted green chile salsa'),
      S('cp', 'Caprese', 'Tomato, basil, balsamic'),
    ],
    fats: keys('av cd fe gc cr'),
    veg: ['Spinach', 'Peppers', 'Onions', 'Mushrooms', 'Tomatoes', 'Asparagus', 'Zucchini', 'Kale', 'Arugula', 'Scallions', 'Cherry tomatoes', 'Broccoli'],
  },
  {
    k: 'sl', label: 'Big salads',
    formats: [
      F('fa', '{s} {p} barley salad', 'Pearl barley', 'grain'), F('qu', '{s} {p} quinoa salad', 'Quinoa', 'grain'),
      F('po', '{s} {p} potato salad bowl', 'Baby potatoes', 'potato'), F('cr', '{s} {p} salad with croutons', 'Croutons or toasted bread', 'bread'),
      F('nd', '{s} {p} noodle salad', 'Soba or rice noodles', 'noodles'), F('cs', '{s} {p} pearl couscous salad', 'Pearl couscous', 'grain'),
      F('wr', '{s} {p} salad wrap', 'Large tortilla', 'tortilla'), F('wi', '{s} {p} wild rice salad', 'Wild rice', 'rice'),
      F('or', '{s} {p} orzo salad', 'Orzo', 'pasta'), F('sp', '{s} {p} salad with roasted sweet potato', 'Sweet potato', 'potato'),
    ],
    proteins: keys('ch sa sh st tu tk eg to sc'),
    sauces: [
      S('cs', 'Caesar', 'Yogurt Caesar dressing'), S('as', 'Asian sesame', 'Soy-sesame-rice vinegar dressing'),
      S('sw', 'Southwest', 'Salsa-lime dressing, cumin'), S('gd', 'Green goddess', 'Herb-yogurt dressing'),
      S('bv', 'Balsamic', 'Balsamic vinaigrette (light)'), S('lh', 'Lemon-herb', 'Lemon-herb vinaigrette'),
      S('hm', 'Honey-mustard', 'Honey-mustard vinaigrette'), S('mg', 'Miso-ginger', 'Miso-ginger dressing'),
      S('ch', 'Chimichurri', 'Chimichurri (parsley, garlic, vinegar)'), S('gv', 'Greek vinaigrette', 'Red wine vinegar, oregano, lemon'),
      S('ps', 'Poppy seed', 'Light poppy seed dressing'),
    ],
    fats: keys('av fe gc wa al ps sf pm bc'),
    veg: ['Romaine', 'Mixed greens', 'Cucumber', 'Cherry tomatoes', 'Red onion', 'Peppers', 'Carrot', 'Radish', 'Kale', 'Cabbage', 'Snap peas', 'Arugula', 'Spinach', 'Beets', 'Broccoli', 'Celery', 'Fennel'],
  },
];

/* ---------- building ideas ---------- */

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const any = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
const byKey = new Map(CUISINES.map((c) => [c.k, c]));

/** The parts of a combined idea, for its recipe; null if the id is not a combined one. */
export function mixParts(id: string) {
  const [m, ck, fk, pk, sk, fat, seedS] = id.split('.');
  if (m !== 'm') return null;
  const c = byKey.get(ck);
  const fm = c?.formats.find((x) => x.k === fk);
  const p = c?.proteins.includes(pk) ? PROTEINS[pk] : undefined;
  const sc = c?.sauces.find((x) => x.k === sk);
  if (!c || !fm || !p || !sc || !FATS[fat]) return null;
  const r = rng(Number(seedS) || 1);
  const pool = c.veg.slice();
  const veg: string[] = [];
  const count = 3 + Math.floor(r() * 2);
  while (veg.length < count && pool.length) veg.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return { cuisine: c, format: fm, proteinKey: pk, protein: p, sauce: sc, fatKey: fat, fat: FATS[fat], veg };
}

/** Rebuilds an idea from its id, or null if the id is not a combined one (or its parts no longer exist). */
export function mixed(id: string): Meal | null {
  const parts = mixParts(id);
  if (!parts) return null;
  const { cuisine: c, format: fm, protein: p, sauce: sc, fat, veg } = parts;
  return {
    id,
    name: cap(fm.title.replace('{s}', sc.adj).replace('{p}', p.name).replace(/\beggs (omelette|frittata)/, '$1')),
    protein: p.weigh,
    carb: fm.carb,
    veg: veg.map((v, i) => (i && !/^(Thai|Korean|French|Okinawan|Padrón)\b/.test(v) ? v.charAt(0).toLowerCase() + v.slice(1) : v)).join(', '),
    extra: sc.desc,
    fat,
    group: p.group,
    carbGroup: fm.group,
    cuisine: c.label,
  };
}

/** A fresh random idea's id, from any cuisine but those given. */
export function randomMixId(excludeCuisines: Set<string> = new Set()): string {
  const open = CUISINES.filter((x) => !excludeCuisines.has(x.label));
  const c = any(open.length ? open : CUISINES);
  return ['m', c.k, any(c.formats).k, any(c.proteins), any(c.sauces).k, any(c.fats), 1 + Math.floor(Math.random() * 99999)].join('.');
}

const choose = (n: number, k: number) => { let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return r; };

/** How big the combiner is: cuisines, distinct dishes (cuisine + format + protein + sauce),
    and full combinations once fat sources and vegetable mixes are counted. */
/** Every cuisine's key, in display order. */
export const CUISINE_KEYS = CUISINES.map((c) => c.k);

/** A random dish from one cuisine. */
export function randomMixIdIn(ck: string): string {
  const c = byKey.get(ck)!;
  return ['m', c.k, any(c.formats).k, any(c.proteins), any(c.sauces).k, any(c.fats), 1 + Math.floor(Math.random() * 99999)].join('.');
}

let dishIndex: { name: string; hay: string; c: Cuisine; f: string; p: string; s: string }[] | null = null;
/** Dishes whose name (or cuisine) contains every word of the query; each gets a fresh fat and vegetable mix. */
export function searchDishes(q: string, limit = 10): string[] {
  const words = q.toLowerCase().split(/[\s,]+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  dishIndex ??= CUISINES.flatMap((c) => c.formats.flatMap((f) => c.proteins.flatMap((p) => c.sauces.map((s) => {
    const name = cap(f.title.replace('{s}', s.adj).replace('{p}', PROTEINS[p].name).replace(/\beggs (omelette|frittata)/, '$1'));
    return { name, hay: `${name} ${c.label} ${f.carb}`.toLowerCase(), c, f: f.k, p, s: s.k };
  }))));
  return dishIndex.filter((d) => words.every((w) => d.hay.includes(w))).slice(0, limit)
    .map((d) => ['m', d.c.k, d.f, d.p, d.s, any(d.c.fats), 1 + Math.floor(Math.random() * 99999)].join('.'));
}

export const MIX_STATS = {
  cuisines: CUISINES.length,
  dishes: CUISINES.reduce((n, c) => n + c.formats.length * c.proteins.length * c.sauces.length, 0),
  combos: CUISINES.reduce((n, c) => n + c.formats.length * c.proteins.length * c.sauces.length * c.fats.length * (choose(c.veg.length, 3) + choose(c.veg.length, 4)), 0),
};
