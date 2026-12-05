/**
 * In-app recipes for meal ideas, written for two people. A combined idea's recipe is
 * built from its parts: each sauce has its own recipe (kind + ingredients, below),
 * each protein its cooking method and time, each carb its preparation (matched from
 * the dish and carb text), vegetables are split into raw and cooked, and the dish
 * format decides how it all comes together. Ideas saved before the combiner get a
 * simpler recipe from their text. Protein and carb amounts stay with the diet plan.
 */
import type { Meal } from './mealdata';
import { mealFor } from './mealdata';
import { mixParts, PROTEINS } from './mealmix';

export interface Recipe {
  meal: Meal;
  minutes: number;
  ingredients: { label: string; items: string[] }[];
  steps: { title: string; text: string }[];
}

/* ---------- sauces: "kind:ingredients", parts joined with " ++ " ----------
   m marinade · r rub or seasoning · c cold sauce or dressing · g glaze · p pan sauce
   s simmer sauce (the protein finishes in it) · f stir-fry sauce · b broth */

const SAUCES: Record<string, string> = {
  'mx.cl': "c:⅓ cup plain Greek yogurt, 1 chipotle in adobo (minced) and 1 tsp of its sauce, juice of ½ lime, pinch of salt",
  'mx.fa': "r:1 tsp chili powder, 1 tsp cumin, ½ tsp smoked paprika, ½ tsp garlic powder, ½ tsp oregano, salt ++ c:4 tbsp salsa",
  'mx.sv': "c:½ cup jarred salsa verde, small handful cilantro, juice of ½ lime",
  'mx.ad': "m:1 tsp chili powder, 1 tsp cumin, ½ tsp oregano, 2 cloves garlic (grated), 1 tbsp cider vinegar, juice of ½ orange, salt",
  'mx.ap': "m:2 tsp chili powder, 1 tsp smoked paprika, juice of ½ orange, 1 tbsp vinegar, 1 clove garlic, ½ tsp cumin, ½ tsp oregano ++ c:½ cup diced pineapple, seared in a hot pan 3 min",
  'mx.av': "c:½ small avocado, ⅓ cup Greek yogurt, juice of 1 lime, small handful cilantro, pinch of chili flakes, salt, water to loosen, blended",
  'mx.mo': "s:1 tbsp chili powder, 1 tbsp cocoa powder, 2 tsp peanut butter, ½ cup tomato sauce, ½ cup stock, 1 tsp honey, pinch of cinnamon",
  'mx.ti': "s:½ onion (sliced), 1 clove garlic, 1 can (14 oz) diced tomatoes, 1–2 chipotles in adobo, ½ tsp oregano",
  'mx.sr': "c:2 tomatoes and ¼ onion charred in a dry pan, 1 chipotle in adobo, 1 clove garlic, salt, blended",
  'mx.cj': "c:1 cup cilantro, ½–1 jalapeño, 1 clove garlic, juice of 1 lime, 3 tbsp water, salt, blended",
  'mx.tj': "r:1 tsp chili powder, zest of 1 lime, ½ tsp cumin, salt ++ c:1 lime, in wedges",
  'mx.ao': "m:1 tsp chili powder, ½ tsp smoked paprika, zest and juice of 1 orange, ½ tsp cumin, 1 clove garlic, salt",

  'kr.go': "g:1½ tbsp gochujang, 1 tbsp soy sauce, 1 tsp honey, 1 tsp rice vinegar, 1 clove garlic, 1 tbsp water",
  'kr.bu': "m:2 tbsp soy sauce, ¼ grated pear or apple, 2 cloves garlic, 1 tsp grated ginger, 1 tsp honey, 1 tsp sesame seeds, 1 scallion",
  'kr.gs': "f:2 tbsp soy sauce, 2 cloves garlic, 1 tsp grated ginger, 1 tsp rice vinegar, 1 scallion, 2 tbsp water",
  'kr.ss': "c:½ tsp chili flakes, 1 tbsp toasted sesame seeds, 1 tbsp soy sauce, 1 tbsp rice vinegar, 1 tsp honey",
  'kr.ya': "g:1 tbsp gochujang, 1 tbsp ketchup, 1 tbsp soy sauce, 1 tsp honey, 2 cloves garlic, 1 tbsp water",
  'kr.dj': "g:1 tbsp miso, 1 clove garlic, 1 tsp honey, 1 tsp rice vinegar, 2 tbsp water",
  'kr.gg': "c:2 tbsp grated ginger, 3 scallions (finely chopped), 1 tbsp soy sauce, 1 tbsp rice vinegar, pinch of salt",
  'kr.kc': "s:1 cup chopped kimchi and 3 tbsp of its juice, ½ onion, ½ tsp chili flakes, ½ cup water",
  'kr.sh': "g:2 tbsp soy sauce, 2 tsp honey, 2 cloves garlic, 1 tsp rice vinegar",
  'kr.gl': "c:½ tsp chili flakes, juice of 1 lime, 1 clove garlic, 1 tbsp soy sauce, 1 tsp honey",

  'jp.te': "g:2 tbsp soy sauce, 2 tbsp mirin, 1 tsp honey, 1 tsp grated ginger, 1 tsp cornstarch in 2 tbsp water",
  'jp.mi': "g:1½ tbsp white miso, 1 tbsp mirin, 1 tsp honey, 1 tsp rice vinegar",
  'jp.po': "c:2 tbsp soy sauce, 1 tbsp lemon juice, 1 scallion, pinch of chili flakes",
  'jp.yu': "c:zest and juice of ½ lemon, ¼ tsp chili flakes, 1 tbsp soy sauce, 1 tbsp water",
  'jp.go': "c:1 tbsp tahini or ground sesame, 1 tbsp soy sauce, 1 tbsp rice vinegar, 1 tsp honey, 2 tbsp water",
  'jp.ka': "r:½ cup panko, 1 beaten egg white, salt and pepper (dip the protein in the egg white, press into the panko, bake on a rack at 425°F / 220°C) ++ c:2 tbsp ketchup, 1 tsp Worcestershire, 1 tsp soy sauce",
  'jp.sh': "m:1 tbsp mirin, ½ tsp salt, 1 tsp grated ginger, 1 scallion, white pepper",
  'jp.wa': "c:2 tbsp soy sauce, ½ tsp wasabi, 1 tsp rice vinegar",
  'jp.gi': "g:1 tbsp grated ginger, 2 tbsp soy sauce, 1 tbsp mirin, 1 tsp honey",
  'jp.cu': "s:½ onion, 1 small carrot, 2 cubes Japanese curry roux (or 1 tbsp curry powder and 1 tbsp flour), 1¼ cups water",

  'th.gc': "s:1½–2 tbsp green curry paste, 1 cup light coconut milk, ½ cup stock, 1 tsp fish sauce, 1 tsp sugar, handful basil",
  'th.rc': "s:1½ tbsp red curry paste, 1 cup light coconut milk, ½ cup stock, 1 tsp fish sauce, 1 tsp sugar, zest of ½ lime",
  'th.pn': "s:1½ tbsp red curry paste, 1 tbsp peanut butter, ¾ cup light coconut milk, 1 tsp fish sauce, 1 tsp sugar, zest of ½ lime",
  'th.ms': "s:1½ tbsp red curry paste, ½ tsp cinnamon, ½ tsp cumin, 1 tbsp peanut butter, 1 cup light coconut milk, juice of ½ lime, 1 tsp fish sauce, 1 tsp brown sugar",
  'th.hb': "f:3 cloves garlic and 1 red chili (chopped), 1 tbsp oyster sauce, 1 tsp soy sauce, 1 tsp fish sauce, 1 tsp sugar, big handful basil",
  'th.lg': "c:1 stalk lemongrass (finely minced), juice of 1 lime, 1 tbsp fish sauce, 1 tsp sugar, 1 chili",
  'th.sa': "c:2 tbsp peanut butter (or powdered peanut butter), 1 tbsp soy sauce, juice of ½ lime, 1 tsp honey, ½ tsp curry powder, hot water to loosen",
  'th.sc': "c:3 tbsp sweet chili sauce, juice of ½ lime, 1 tsp fish sauce",
  'th.ty': "b:3 cups stock, 3 slices ginger, 1 stalk lemongrass (bruised), zest and juice of 1 lime, 1 tbsp fish sauce, 1 tsp sriracha, 1 tsp sugar",
  'th.gp': "m:4 cloves garlic, ½ tsp white pepper, 1 tbsp chopped cilantro stems, 1 tbsp oyster sauce, 1 tsp soy sauce",
  'th.ta': "f:2 tbsp lime juice, 1 tbsp brown sugar, 1 tbsp ketchup, 1 tbsp fish sauce, 1 chili, 2 tbsp water",

  'vn.lg': "m:2 stalks lemongrass (minced), 2 cloves garlic, 1 shallot, 1 tbsp fish sauce, 1 tsp sugar, black pepper",
  'vn.ca': "g:1 tbsp sugar melted to amber in a dry pan, then 1½ tbsp fish sauce, 3 tbsp water, 1 shallot and lots of black pepper",
  'vn.nc': "c:2 tbsp fish sauce, 2 tbsp lime juice, 1 tbsp sugar, 4 tbsp warm water, 1 clove garlic, 1 chili",
  'vn.gl': "c:2 cloves garlic, juice of 1 lime, 1 chili, 1 tbsp fish sauce, 1 tsp sugar",
  'vn.fs': "m:1 tsp five-spice, 2 cloves garlic, 1 tsp honey, 1 tbsp soy sauce, 1 tsp fish sauce",
  'vn.cl': "m:1 stalk lemongrass, 1 chili, 1 shallot, 1 tbsp fish sauce, 1 tsp sugar",
  'vn.gi': "f:1 tbsp grated ginger, 1 tbsp fish sauce, 1 tsp sugar, 2 scallions, 2 tbsp water",
  'vn.td': "m:1 tsp turmeric, 1 tsp grated ginger, 1 tbsp fish sauce ++ c:big handful dill and 2 scallions, tossed into the pan at the end",
  'vn.hl': "c:handful mint, handful cilantro, juice of 1 lime, 1 tbsp fish sauce, 1 tsp sugar, 1 chili, chopped and stirred together",

  'cn.kp': "f:1 tbsp soy sauce, 1 tbsp rice vinegar, 1 tsp sugar, 1 tsp cornstarch, 2 tbsp water, ½ tsp chili flakes, 2 cloves garlic",
  'cn.gs': "f:3 cloves garlic, 2 tbsp soy sauce, 1 tbsp rice vinegar, 1 tsp sugar, 1 tsp cornstarch, 3 tbsp water",
  'cn.bb': "f:1½ tbsp black bean garlic sauce, 2 cloves garlic, 1 tsp soy sauce, 1 tsp cornstarch, ¼ cup water",
  'cn.gt': "g:1 tbsp soy sauce, 1 tbsp rice vinegar, 1 tbsp hoisin, 1 tsp sugar, 1 tsp cornstarch, 3 tbsp water, ½ tsp chili flakes, 1 tsp grated ginger",
  'cn.sz': "f:1 tbsp chili-garlic sauce, 1 tsp miso, ½ tsp black pepper, 2 cloves garlic, 1 tsp soy sauce, 1 tsp sugar, 3 tbsp water",
  'cn.ho': "g:2 tbsp hoisin, 1 tsp grated ginger, 1 clove garlic, 1 tbsp soy sauce, 1 tbsp water",
  'cn.mp': "s:1 tbsp chili-garlic sauce, 1 tbsp miso, 2 cloves garlic, 1 tsp ginger, ½ tsp black pepper, ¾ cup stock, 1 tsp cornstarch in 1 tbsp water",
  'cn.sp': "r:½ tsp salt, ½ tsp white pepper, ½ tsp five-spice, 1 tbsp cornstarch (toss the protein in it) ++ f:2 cloves garlic, 1 chili and 2 scallions, chopped",
  'cn.le': "g:juice and zest of 1 lemon, 1 tbsp honey, 1 tsp soy sauce, 1 tsp cornstarch, 3 tbsp water",
  'cn.ss': "g:2 tbsp rice vinegar, 1 tbsp ketchup, 1 tbsp sugar, 1 tsp soy sauce, 1 tsp cornstarch, 3 tbsp pineapple juice or water",
  'cn.oy': "f:2 tbsp oyster sauce, 1 tsp soy sauce, 2 cloves garlic, 1 tsp cornstarch, 3 tbsp water",
  'cn.cg': "c:1–2 tbsp chili-garlic sauce, 1 tsp soy sauce, 1 tsp rice vinegar",
  'cn.gs2': "c:2 tbsp grated ginger, 4 scallions (finely chopped), ½ tsp salt, with 1 tsp very hot oil poured over",
  'cn.cs': "m:2 tbsp hoisin, 1 tsp five-spice, 1 tbsp soy sauce, 1 tsp honey, 1 clove garlic",

  'in.tm': "m:⅓ cup Greek yogurt, 1 tsp garam masala, 1 tsp cumin, 1 tsp paprika, 1 clove garlic ++ s:½ onion, 2 cloves garlic, 1 tsp ginger, 2 tsp garam masala, 1 tsp paprika, 1 cup crushed tomatoes, 3 tbsp Greek yogurt stirred in off the heat",
  'in.bu': "s:½ onion, 2 cloves garlic, 1 tsp ginger, 1 tsp garam masala, 1 tsp paprika, 1 cup tomato purée, 2 tbsp evaporated or 2% milk",
  'in.vi': "s:1 onion, 3 cloves garlic, 1 tsp ginger, 1 tbsp vindaloo paste (or 1 tsp each cumin, paprika and cayenne), 2 tbsp vinegar, ½ cup crushed tomatoes, ½ cup water",
  'in.ko': "s:½ onion, 2 cloves garlic, 1 tsp ginger, 1 tsp garam masala, ½ tsp turmeric, ¼ tsp ground cardamom, ⅓ cup water, ½ cup Greek yogurt stirred in on low heat",
  'in.sa': "s:4 cups spinach wilted and blended, ½ onion, 2 cloves garlic, 1 tsp ginger, 1 tsp cumin, 1 tsp garam masala, 1 green chili",
  'in.ta': "m:½ cup Greek yogurt, 1 tsp each paprika, cumin and garam masala, ½ tsp turmeric, juice of ½ lemon, 2 cloves garlic, 1 tsp ginger; an hour if you can",
  'in.ma': "s:½ onion, 2 cloves garlic, 1 tsp ginger, 1½ tbsp curry powder, 1 cup crushed tomatoes, 1 tsp lemon juice, ½ cup water",
  'in.ja': "s:1 onion and 1 pepper in chunks, 2 cloves garlic, 1 tsp ginger, 1 tsp cumin, 1 tsp garam masala, ½ tsp chili, 2 chopped tomatoes",
  'in.rj': "s:1 onion, 3 cloves garlic, 1 tsp ginger, 1 tsp paprika, 1 tsp garam masala, ½ tsp fennel, ¼ tsp ground cardamom, ½ cup crushed tomatoes, 3 tbsp Greek yogurt, ½ cup water",
  'in.ch': "s:1 onion, 2 cloves garlic, 1 tsp ginger, 1 tsp black pepper, 1 tsp fennel seed, 1 tsp coriander, ½ tsp turmeric, 1 bay leaf, 2 tomatoes, ½ cup water",
  'in.ka': "s:1 onion and 1 pepper in chunks, 2 cloves garlic, 1 tsp ginger, 1 tsp each coriander, cumin and garam masala, 2 tomatoes",
  'in.gc': "s:½ onion, 2 cloves garlic, 1 tsp ginger, 1 tsp each cumin and coriander, ½ tsp turmeric, ½ tsp chili, 1 tbsp vinegar, ¾ cup light coconut milk",
  'in.ac': "m:⅓ cup Greek yogurt, 1 tsp each fennel, mustard and cumin seed (lightly crushed), ½ tsp turmeric, 1 tbsp lemon juice, 1 clove garlic",

  'gr.lo': "m:juice of 1 lemon, 1 tsp dried oregano, 2 cloves garlic, salt and pepper",
  'gr.tz': "c:½ cup Greek yogurt, ⅓ cucumber (grated and squeezed dry), 1 clove garlic, 1 tbsp chopped dill, squeeze of lemon, salt",
  'gr.so': "m:juice of 1 lemon, 1 tsp oregano, 2 cloves garlic, ½ tsp paprika, salt and pepper (on skewers if you have them)",
  'gr.gl': "c:juice of 1 lemon, 2 cloves garlic, handful chopped parsley, salt, a splash of water",
  'gr.tc': "s:½ onion, 2 cloves garlic, 1 can (14 oz) crushed tomatoes, ½ cinnamon stick (or ¼ tsp ground), 1 bay leaf, ½ tsp allspice",
  'gr.dy': "c:½ cup Greek yogurt, 2 tbsp chopped dill, squeeze of lemon, salt",
  'gr.hc': "c:handful parsley, 1 tbsp capers, juice of ½ lemon, 1 clove garlic, 2 tbsp water, finely chopped",
  'gr.sp': "p:2 cups spinach, 2 scallions, 2 tbsp dill, 1 clove garlic, squeeze of lemon",
  'gr.rp': "c:1 jarred roasted red pepper, 1 clove garlic, 1 tsp red wine vinegar, ½ tsp smoked paprika, salt, blended",
  'gr.kt': "s:1 cup crushed tomatoes, 6 kalamata olives (sliced), 1 clove garlic, 1 tsp oregano, splash of red wine vinegar",

  'lv.sw': "m:1 tsp cumin, 1 tsp paprika, ½ tsp turmeric, ½ tsp cinnamon, ½ tsp allspice, 2 cloves garlic, juice of ½ lemon ++ c:⅓ cup Greek yogurt, 1 clove garlic, squeeze of lemon, salt",
  'lv.za': "r:1 tsp dried thyme, 1 tsp sesame seeds, zest of 1 lemon, salt ++ c:juice of 1 lemon",
  'lv.sl': "r:zest of 1 lemon, salt and pepper ++ c:½ red onion (thinly sliced), juice of 1 lemon and parsley, left 10 min",
  'lv.tl': "c:1 tbsp tahini, juice of 1 lemon, 1 clove garlic, 3–4 tbsp cold water, salt, whisked until smooth and pourable",
  'lv.to': "c:⅓ cup Greek yogurt, 2–3 cloves garlic (grated), juice of ½ lemon, salt",
  'lv.bh': "m:½ tsp each paprika, cumin, cinnamon and black pepper, pinch of allspice, 1 clove garlic, juice of ½ lemon, salt",
  'lv.tw': "m:⅓ cup Greek yogurt, 3 cloves garlic, 1 tsp paprika, ½ tsp cumin, 1 tbsp tomato paste, juice of ½ lemon, salt",
  'lv.pm': "g:1 tbsp balsamic vinegar and ⅓ cup pomegranate juice (simmered until syrupy), ½ tsp cumin, 1 clove garlic",
  'lv.ap': "m:½ tsp chili flakes, ½ tsp paprika, 2 cloves garlic, juice of ½ lemon, salt",
  'lv.kf': "r:1 tsp cumin, ½ tsp coriander, ½ tsp cinnamon, ¼ onion (grated), handful chopped parsley, salt (mix into ground meat for kofta, or rub on)",

  'it.ma': "s:1 cup crushed tomatoes or passata, 2 cloves garlic, ½ tsp dried oregano, a few basil leaves, salt",
  'it.pe': "c:1 cup basil, 1 small clove garlic, 1 tbsp parmesan, 1 tbsp pine nuts, juice of ½ lemon, 2–3 tbsp water, blended (or 2 tbsp jarred pesto)",
  'it.lg': "p:2 cloves garlic, zest and juice of 1 lemon, ¼ cup stock, handful chopped parsley",
  'it.ar': "s:1 cup crushed tomatoes, 3 cloves garlic, ½–1 tsp chili flakes, salt, parsley",
  'it.pu': "s:1 cup crushed tomatoes, 2 cloves garlic, 1 tbsp capers, 6 olives (sliced), 1–2 anchovies, pinch of chili flakes",
  'it.ca': "s:½ onion, 1 pepper (sliced), 2 cloves garlic, 1 cup crushed tomatoes, 1 sprig rosemary, a splash of red wine",
  'it.pi': "p:juice of 1 lemon, 1 tbsp capers, ¼ cup white wine, ¼ cup stock, parsley",
  'it.mr': "p:1 cup sliced mushrooms, ⅓ cup Marsala wine, ¼ cup stock, 1 tsp cornstarch in 1 tbsp water, thyme",
  'it.sd': "s:4 sun-dried tomatoes (chopped), 2 cloves garlic, ½ cup stock, 2 tbsp milk or light cream, handful basil",
  'it.rp': "c:2 jarred roasted red peppers, 1 clove garlic, 1 tsp balsamic, pinch of chili, salt, blended",
  'it.sv': "c:big handful parsley, 1 tbsp capers, 1 anchovy (optional), zest and juice of ½ lemon, 1 clove garlic, 2 tbsp water, finely chopped",
  'it.gc': "p:4 cloves garlic (thinly sliced) cooked gently in the plan's oil until just golden, ½ tsp chili flakes, parsley, a splash of pasta water",
  'it.vo': "s:1 cup tomato passata, 2 cloves garlic, pinch of chili flakes, 3 tbsp milk or light cream",
  'it.ba': "g:2 tbsp balsamic vinegar and 1 tsp honey, reduced 3–4 min until syrupy ++ c:handful basil leaves",
  'it.rl': "m:1 sprig rosemary (chopped), zest of 1 lemon, 2 cloves garlic, salt and pepper",
  'it.fd': "s:1 cup crushed tomatoes, 3 cloves garlic, 1 tsp chili flakes, 1 tsp oregano, a splash of white wine",

  'fr.dj': "p:1 tbsp Dijon mustard, ¼ cup white wine, ¼ cup stock, 1 tsp thyme leaves, 1 small shallot (minced)",
  'fr.pr': "s:½ onion, 2 cloves garlic, 1 cup chopped tomatoes, 1 tsp herbes de Provence, 6 olives, a splash of white wine",
  'fr.hp': "r:1½ tsp herbes de Provence, zest of 1 lemon, salt and pepper ++ c:juice of 1 lemon",
  'fr.bb': "p:1 small shallot (minced), ¼ cup white wine, juice of ½ lemon, 2 tbsp milk, with the plan's butter whisked in off the heat",
  'fr.ta': "p:1 shallot (minced), ¼ cup white wine, 3 tbsp light cream or milk, 1 tbsp chopped tarragon, 1 tsp Dijon",
  'fr.me': "p:juice of 1 lemon, 1 tbsp capers, handful chopped parsley, the plan's butter",
  'fr.rw': "p:1 shallot (minced), ½ cup red wine, ½ cup stock, 1 sprig thyme, reduced by half",
  'fr.ra': "s:½ onion, 1 small zucchini and ½ eggplant (cubed), 1 pepper, 2 cloves garlic, 1 cup crushed tomatoes, thyme",
  'fr.vi': "c:2 tomatoes (finely diced), handful basil, juice of ½ lemon, 1 small shallot, salt and pepper",
  'fr.cs': "p:1 cup sliced mushrooms, 1 shallot, ¼ cup white wine, ½ cup crushed tomatoes, ¼ cup stock, tarragon or parsley",
  'fr.ap': "p:1 tbsp coarsely crushed black peppercorns (pressed onto the protein before cooking), ⅓ cup stock, 2 tbsp light cream or evaporated milk",
  'fr.mn': "p:½ cup white wine, 3 cloves garlic, 1 shallot, handful chopped parsley",

  'es.aj': "p:4 cloves garlic (sliced), ½ tsp chili flakes, a splash of white wine or lemon, parsley",
  'es.sp': "m:1½ tsp smoked paprika, 2 cloves garlic, juice of ½ lemon, salt",
  'es.ro': "c:1 jarred roasted red pepper, 1 tbsp toasted almonds (from the fat allowance), 1 clove garlic, 1 tsp sherry or red wine vinegar, ½ tsp smoked paprika, salt, blended",
  'es.st': "s:pinch of saffron (soaked in 2 tbsp hot water), ½ onion, 2 cloves garlic, 1 cup crushed tomatoes, ½ tsp smoked paprika",
  'es.sh': "p:2 tbsp sherry vinegar, 3 cloves garlic, ¼ cup stock, parsley",
  'es.ch': "r:1½ tsp smoked paprika, 2 cloves garlic, ½ tsp fennel seed (crushed), ½ tsp oregano, pinch of cayenne, salt",
  'es.mv': "c:big handful cilantro, 2 cloves garlic, ½ tsp cumin, 1 tbsp sherry or white wine vinegar, 2 tbsp water, salt, blended",
  'es.pq': "c:1 cup jarred roasted red peppers, 1 clove garlic, ½ tsp smoked paprika, 1 tsp sherry or red wine vinegar, salt, blended",
  'es.lp': "c:juice of 1 lemon, handful chopped parsley, 2 cloves garlic, salt",
  'es.so': "s:1 onion and 1 pepper (finely chopped), 3 cloves garlic, 1 cup grated tomato, cooked slowly 15–20 min",

  'pt.pp': "m:2 red chilies, juice of 1 lemon, 3 cloves garlic, 1 tsp paprika, ½ tsp oregano, 1 tbsp vinegar, salt, blended",
  'pt.gw': "p:3 cloves garlic, ⅓ cup white wine, 1 bay leaf, parsley",
  'pt.lc': "c:juice of 1 lemon, handful cilantro, 2 cloves garlic, salt",
  'pt.pg': "m:1½ tsp sweet paprika (or 1 tbsp red pepper paste), 3 cloves garlic, ¼ cup white wine, 1 bay leaf, salt; 30 min",
  'pt.bl': "m:2 bay leaves (crumbled), 3 cloves garlic, 1 tbsp vinegar, ½ tsp paprika, salt",
  'pt.cg': "c:big handful cilantro, 2 cloves garlic, juice of 1 lemon, salt",
  'pt.to': "s:2 onions (sliced), 2 cloves garlic, 2 tomatoes (chopped), 1 bay leaf, a splash of vinegar, cooked slowly 15 min",

  'ma.ch': "m:big handful cilantro and parsley, 2 cloves garlic, 1 tsp cumin, 1 tsp paprika, pinch of chili, juice of 1 lemon, salt, blended or finely chopped (keep a spoonful to serve)",
  'ma.ha': "m:1–2 tbsp harissa paste, juice of ½ lemon, 1 clove garlic, salt",
  'ma.rh': "m:1 tsp cumin, ½ tsp each coriander, cinnamon, ground ginger and paprika, 2 cloves garlic, juice of ½ lemon, salt",
  'ma.pl': "s:zest of 1 lemon and a squeeze of its juice, 8 green olives, ½ onion, 1 clove garlic, pinch of saffron or turmeric, ½ cup stock",
  'ma.ac': "s:½ onion, 4 dried apricots (chopped), 1 tsp cinnamon, 1 tsp ginger, ½ tsp cumin, 1 cup stock",
  'ma.sg': "s:pinch of saffron, 1 tsp ground ginger, ½ tsp turmeric, 1 grated onion, 2 cloves garlic, 1 cup stock",
  'ma.cp': "r:1 tsp cumin, 1 tsp paprika, ½ tsp coriander, salt ++ c:juice of 1 lemon",
  'ma.th': "s:½ onion, 1 pepper, 2 cloves garlic, 1 tsp cumin, 1 tsp paprika, 1 tbsp harissa, 1 can (14 oz) crushed tomatoes",
  'ma.my': "c:½ cup Greek yogurt, 1 tbsp chopped mint (or 1 tsp dried), squeeze of lemon, salt",

  'tr.ad': "r:½ tsp chili flakes, 1 tsp cumin, ½ tsp paprika, salt ++ c:½ red onion (sliced) tossed with zest of ½ lemon and parsley",
  'tr.gy': "c:½ cup Greek yogurt, 1 clove garlic, salt, topped with a pinch of chili flakes warmed in a few drops of the plan's oil",
  'tr.ur': "m:1 tsp smoked paprika, pinch of chili flakes, 2 cloves garlic, juice of ½ lemon, salt",
  'tr.su': "r:zest of 1 lemon, salt ++ c:½ red onion (thinly sliced), handful parsley, squeeze of lemon",
  'tr.tp': "m:1 tbsp tomato paste, 1 tsp paprika, 2 cloves garlic, 1 tsp cumin, juice of ½ lemon",
  'tr.ld': "c:juice of 1 lemon, 2 tbsp chopped dill, 1 clove garlic, salt",
  'tr.is': "s:1 cup tomato passata, 1 tsp paprika, salt ++ c:⅓ cup Greek yogurt",
  'tr.po': "g:1 tbsp balsamic vinegar and ⅓ cup pomegranate juice (simmered until syrupy), 1 clove garlic ++ c:handful mint leaves",
  'tr.ke': "r:1 tsp paprika, 1 tsp cumin, 1 tsp oregano, ½ tsp chili flakes, salt",

  'pe.aa': "m:½ yellow pepper and ½ jalapeño (blended), juice of 1 lime, 2 cloves garlic, ½ tsp cumin, ¼ tsp turmeric, salt",
  'pe.av': "c:1 cup cilantro, 1 jalapeño, 2 tbsp light mayo or Greek yogurt, 1 clove garlic, juice of 1 lime, salt, blended",
  'pe.an': "m:1 tsp paprika, ½ tsp chili powder, 2 tbsp red wine vinegar, 2 cloves garlic, 1 tsp cumin, ½ tsp oregano, salt; 30 min",
  'pe.lt': "c:juice of 3 limes, ¼ red onion (thinly sliced), ½ chili, handful cilantro, 1 clove garlic, salt",
  'pe.hu': "c:½ yellow pepper, ¼ tsp turmeric, ¼ cup light feta, 3 tbsp milk, 2 saltine crackers, salt, blended",
  'pe.sa': "f:2 tbsp soy sauce, 1 tbsp red wine vinegar, 1 tsp sriracha, 2 cloves garlic, 1 tsp cumin",
  'pe.br': "m:1 tsp cumin, 1 tsp paprika, 3 cloves garlic, 1 tbsp soy sauce, juice of 1 lime, ½ tsp oregano, pepper",
  'pe.ro': "c:1 red chili or ½ jalapeño, juice of 1 lime, 1 clove garlic, 2 tbsp water, salt, blended",

  'br.cu': "r:coarse salt and black pepper ++ c:2 cloves garlic (minced) and juice of 1 lime",
  'br.mq': "s:½ onion, 1 pepper (sliced), 2 tomatoes, 2 cloves garlic, ¾ cup light coconut milk, juice of 1 lime, handful cilantro, 1 tsp paprika",
  'br.vi': "c:1 tomato, ½ onion and ½ pepper (finely diced), 2 tbsp vinegar, parsley, salt",
  'br.gl': "m:3 cloves garlic, juice of 1 lime, salt and pepper",
  'br.ml': "c:½ jalapeño or other hot chili, juice of 1 lime, 1 tbsp vinegar, pinch of salt",
  'br.cl': "p:½ cup light coconut milk, juice of 1 lime, handful cilantro, 1 clove garlic",

  'cb.je': "m:2 scallions, ½–1 jalapeño (or habanero for more heat), 2 cloves garlic, 1 tsp allspice, 1 tsp thyme, 1 tbsp soy sauce, juice of 1 lime, 1 tsp brown sugar, pinch of cinnamon, blended; 30 min or overnight",
  'cb.mo': "m:juice of 1 orange and 1 lime, 4 cloves garlic, 1 tsp cumin, 1 tsp oregano, salt",
  'cb.cu': "s:½ onion, 2 cloves garlic, 1 tsp ginger, 1½ tbsp curry powder, ½ jalapeño, 1 sprig thyme, 1 cup stock or light coconut milk",
  'cb.bs': "s:½ onion, 1 pepper, 2 cloves garlic, 1 tsp brown sugar (melted dark in the pan first), 1 tbsp soy sauce, 1 tbsp ketchup, 1 sprig thyme, ½ cup water",
  'cb.es': "c:½ onion and ½ pepper (sliced), ½ jalapeño (sliced), ⅓ cup vinegar, pinch of allspice, pinch of sugar, simmered 2 min and poured over the cooked protein",
  'cb.ph': "c:½ cup finely diced pineapple, ¼ red onion, ¼–½ habanero (minced), juice of 1 lime, cilantro, salt",
  'cb.so': "s:½ onion, ½ pepper, 3 cloves garlic and a handful of cilantro blended into a sofrito, 1 tsp oregano, ½ cup tomato sauce",
  'cb.lg': "m:juice of 1 lime, 3 cloves garlic, 1 tsp thyme, salt and pepper",
  'cb.ad': "r:½ tsp garlic powder, ½ tsp onion powder, ½ tsp each cumin, coriander and turmeric, ½ tsp oregano, salt",
  'cb.ml': "c:½ mango (diced), ¼ red onion, juice of 1 lime, cilantro, pinch of chili, salt",

  'cj.bl': "r:1 tsp paprika, ½ tsp each garlic powder, onion powder, thyme, oregano and black pepper, ¼ tsp cayenne, salt (cook in a very hot pan)",
  'cj.ca': "r:1½ tsp Cajun seasoning, salt ++ c:lemon wedges",
  'cj.cr': "s:½ onion, ½ pepper, 1 celery stalk, 2 cloves garlic, 1 cup crushed tomatoes, 1 tsp Cajun seasoning, 1 bay leaf, hot sauce",
  'cj.lb': "p:juice of 1 lemon, 2 cloves garlic, the plan's butter, ¼ cup stock, parsley",
  'cj.hh': "g:1 tbsp honey warmed with ½ tsp chili flakes and 1 tsp hot sauce",
  'cj.bb': "g:3 tbsp barbecue sauce (low sugar), 1 tsp cider vinegar",
  'cj.re': "c:3 tbsp Greek yogurt, 1 tbsp light mayo, 1 tsp grainy mustard, 1 tsp chopped pickles, 1 tsp hot sauce, ½ tsp paprika, squeeze of lemon",
  'cj.gh': "c:2 cloves garlic, handful chopped parsley, 1 tsp thyme, juice of ½ lemon, salt",
  'cj.gu': "s:½ onion, ½ pepper, 1 celery stalk, 2 cloves garlic, 1 tsp Cajun seasoning, ½ tsp thyme, 1 bay leaf, 1½ cups stock",
  'cj.mv': "c:2 tbsp yellow mustard, 2 tbsp cider vinegar, 1 tsp honey, ½ tsp paprika, pinch of cayenne",

  'us.bb': "g:3 tbsp barbecue sauce (low sugar), 1 tsp cider vinegar",
  'us.bu': "g:3 tbsp cayenne hot sauce (Frank's style), with a little of the plan's butter melted in if you like",
  'us.hm': "c:1½ tbsp Dijon or yellow mustard, 2 tsp honey, 1 tsp cider vinegar",
  'us.rh': "c:⅓ cup Greek yogurt, 1 tbsp chopped dill, 1 tbsp chives, ½ tsp garlic powder, ½ tsp onion powder, squeeze of lemon, salt, a splash of milk",
  'us.cm': "g:1 chipotle in adobo (minced), 2 tsp maple syrup, 1 tsp cider vinegar, 1 tbsp water",
  'us.sm': "r:1½ tsp smoked paprika, ½ tsp garlic powder, ½ tsp onion powder, ½ tsp brown sugar, salt and pepper",
  'us.nh': "g:1 tsp cayenne, ½ tsp paprika, ½ tsp garlic powder, 1 tsp honey, 1 tsp of the plan's oil, pinch of salt ++ c:pickle slices",
  'us.lp': "r:zest of 1 lemon, 1 tsp cracked black pepper, ½ tsp garlic powder, salt ++ c:juice of ½ lemon",
  'us.ac': "g:3 tbsp apple cider vinegar, 1 tsp honey, 1 tsp Dijon, reduced 2–3 min",
  'us.mt': "r:1½ tsp Montreal steak spice",

  'ph.ad': "s:3 tbsp soy sauce, 3 tbsp cane or white vinegar, 4 cloves garlic (smashed), 2 bay leaves, 1 tsp whole peppercorns, ½ cup water, simmered uncovered until reduced",
  'ph.cs': "m:3 tbsp soy sauce, juice of 1 lime, 2 cloves garlic, pepper",
  'ph.sn': "b:3 cups water or stock, juice of 2 limes, ½ onion, 2 tomatoes, 1 green chili, 1 tbsp fish sauce",
  'ph.me': "s:½ onion, 2 cloves garlic, 1 cup tomato sauce, 2 tbsp soy sauce, juice of ½ lemon, 1 bay leaf, ½ cup water",
  'ph.in': "m:juice of 1 lime, 1 stalk lemongrass (minced), 3 cloves garlic, 1 tsp paprika, 1 tbsp vinegar, salt and pepper",
  'ph.bi': "p:3 tbsp soy sauce, juice of 1 lemon, 1 onion in rings, pepper",
  'ph.sg': "g:3 tbsp sweet chili sauce, 2 cloves garlic, 1 tsp soy sauce",
  'ph.gg': "b:2 tbsp sliced ginger, 3 cloves garlic, ½ onion, 3 cups stock, 1 tbsp fish sauce",
  'ph.kk': "s:2 tbsp peanut butter, 1 tsp paprika, ½ onion, 2 cloves garlic, 1 cup stock, 1 tbsp fish sauce",

  'id.sa': "m:1 tbsp soy sauce, 1 tsp brown sugar, ½ tsp turmeric, 1 clove garlic ++ c:2 tbsp peanut butter, 1 tbsp soy sauce, 1 tsp honey, juice of ½ lime, 1 tsp sambal oelek, hot water to loosen",
  'id.re': "s:2 shallots, 2 cloves garlic, 1 tsp ginger, 1 stalk lemongrass, 2 chilies and ½ tsp turmeric (blended), ¾ cup light coconut milk, zest of ½ lime, simmered until thick",
  'id.sb': "c:1–2 tbsp sambal oelek, juice of ½ lime, pinch of sugar",
  'id.km': "f:2 tbsp soy sauce, 1 tbsp brown sugar, 2 cloves garlic, 1 chili",
  'id.la': "b:1½ tbsp red curry paste, 1 tsp curry powder, ¾ cup light coconut milk, 2 cups stock, 1 tsp fish sauce, juice of ½ lime",
  'id.lt': "m:1 stalk lemongrass, 1 tsp turmeric, 1 tsp grated ginger, 2 cloves garlic, 1 shallot, salt, blended",
  'id.ba': "s:4 red chilies, 2 shallots, 2 cloves garlic and 2 tomatoes blended and fried 8 min, juice of ½ lime, pinch of sugar",
  'id.rr': "m:2 red chilies, 1 tsp ginger, 2 cloves garlic, 1 shallot, juice of 1 lime, salt, pounded or blended",
  'id.so': "b:3 cups stock, 1 tsp turmeric, 1 stalk lemongrass, 2 slices ginger, zest and juice of 1 lime",

  'hw.sg': "c:3 tbsp soy sauce, 1 tsp grated ginger, 1 scallion, 1 tsp rice vinegar",
  'hw.sm': "c:2 tbsp light mayo, 1 tbsp Greek yogurt, 1–2 tsp sriracha, squeeze of lime",
  'hw.hh': "g:2 tbsp ketchup, 1 tbsp soy sauce, 1 tbsp pineapple juice, 1 tsp brown sugar, 1 tsp grated ginger, 1 clove garlic",
  'hw.ka': "r:1 tsp smoked paprika, 1 tsp salt; pork is best slow-cooked (slow cooker 8 h or oven at 300°F / 150°C for 3 h) and shredded",
  'hw.tp': "g:2 tbsp soy sauce, 1 tbsp mirin, 3 tbsp pineapple juice, 1 tsp grated ginger, 1 tsp cornstarch ++ c:½ cup pineapple chunks, seared 2–3 min",
  'hw.wl': "c:2 tbsp soy sauce, ½ tsp wasabi, juice of 1 lime",
  'hw.pg': "c:½ cup finely diced pineapple, 1 tsp grated ginger, ½ chili, juice of ½ lime, salt",
  'hw.pf': "g:3 tbsp mango nectar or orange juice, 1 tsp honey, 1 tsp soy sauce, reduced 2 min",
  'hw.se': "c:2 tbsp soy sauce, 1 tsp toasted sesame seeds, 1 tsp honey, 1 tsp rice vinegar",

  'pr.ko': "r:½ onion (grated and squeezed), zest of 1 lemon, ½ tsp black pepper, ½ tsp turmeric, salt (mix into ground meat for kebabs, or rub on)",
  'pr.sl': "m:pinch of saffron (soaked in 2 tbsp hot water), ¼ cup Greek yogurt, juice of 1 lemon, ½ grated onion, salt; an hour if you can",
  'pr.gs': "s:2 cups chopped parsley, cilantro and dill (fried 5 min), ½ onion, 1 tsp turmeric, juice of 1 lime, 1 cup stock",
  'pr.fs': "s:¾ cup pomegranate juice, 1 tbsp balsamic vinegar, 2 tbsp ground walnuts (from the fat allowance), ½ onion, ½ tsp cinnamon, ½ tsp turmeric, simmered until thick",
  'pr.zr': "c:2 tbsp dried cranberries warmed 2 min with a pinch of saffron and 1 tsp sugar",
  'pr.ad': "r:½ tsp each cinnamon, ground cardamom and cumin, salt and pepper",
  'pr.dl': "s:zest and juice of 1 lime, 1 tsp turmeric, ½ onion, 1 cup stock",
  'pr.cy': "c:½ cup Greek yogurt, ⅓ cucumber (finely diced), 1 tbsp chopped mint, salt",

  'et.be': "m:1 tsp paprika, ¼ tsp cayenne, ¼ tsp each ground ginger, cinnamon, cumin and coriander, 2 cloves garlic, 1 tsp grated ginger, salt",
  'et.mi': "r:½ tsp cayenne, ¼ tsp ground cardamom, salt (rub on or sprinkle at the end; it is hot)",
  'et.aw': "m:a squeeze of lemon, 1 tbsp water, 1 tsp paprika, ¼ tsp cayenne, ¼ tsp each ground ginger, cinnamon, cumin and coriander, stirred into a paste",
  'et.ti': "p:1 onion (sliced), 1 jalapeño (sliced), 1 sprig rosemary, 1 clove garlic, tossed in the hot pan with the protein at the end",
  'et.al': "s:1 onion, 2 cloves garlic, 1 tsp ginger, 1 tsp turmeric, 1 green chili, ½ cup stock",
  'et.wa': "s:2 onions (finely chopped, cooked dry 10 min first), 1 tsp paprika, ¼ tsp cayenne, ¼ tsp each ground ginger, cinnamon, cumin and coriander, 2 cloves garlic, 1 tsp ginger, 1 tbsp tomato paste, 1 cup stock",

  'de.sm': "g:2 tbsp grainy mustard, 1 tsp honey, 1 tsp cider vinegar",
  'de.ja': "p:1 cup sliced mushrooms, ½ onion (sliced), ¾ cup stock, 1 tsp cornstarch in 1 tbsp water, ½ tsp thyme",
  'de.pa': "s:½ onion, 1 red pepper (sliced), 1 tbsp sweet paprika, 1 tbsp tomato paste, ¾ cup stock",
  'de.kr': "r:1 tsp caraway seeds (crushed), 1 tsp marjoram, 1 clove garlic (grated), ½ tsp paprika, salt",
  'de.ap': "p:1 apple (sliced), ½ onion (sliced), ½ cup apple cider or stock, ½ tsp thyme",
  'de.dl': "c:⅓ cup Greek yogurt, 1 tbsp chopped dill, 1 tsp Dijon, squeeze of lemon, salt",
  'de.ho': "c:⅓ cup Greek yogurt, 1–2 tsp prepared horseradish, squeeze of lemon, salt",

  'gb.gr': "p:1 onion (sliced thin and cooked slowly 10 min), 1 tsp flour, ¾ cup stock, 1 tsp Worcestershire",
  'gb.mm': "c:small handful mint (finely chopped), 2 tbsp cider vinegar, 1 tsp sugar, 1 tbsp hot water",
  'gb.pa': "p:1 tsp flour (cooked in the pan 1 min), ¾ cup milk, small handful parsley (chopped), pinch of nutmeg",
  'gb.ta': "c:⅓ cup Greek yogurt, 1 tbsp capers, 1 tbsp chopped pickles, 1 tsp chopped dill, squeeze of lemon",
  'gb.wo': "m:1 tbsp Worcestershire, 1 tsp English or Dijon mustard, ½ tsp thyme, 1 clove garlic, salt",
  'gb.cu': "s:½ onion, 1 clove garlic, 1 tbsp mild curry powder, 1 tsp tomato paste, ¾ cup stock, 1 tsp cornstarch in 1 tbsp water",
  'gb.so': "s:½ onion, 1 carrot, ¾ cup stout (or stock), 1 tsp tomato paste, 1 tsp Worcestershire, 1 bay leaf",
  'gb.ho': "c:⅓ cup Greek yogurt, 1–2 tsp prepared horseradish, 1 tsp chopped chives, salt",

  'ee.pa': "s:1 onion, 1 tbsp sweet paprika, 1 red pepper (sliced), ¾ cup stock ++ c:3 tbsp Greek yogurt, stirred in off the heat",
  'ee.di': "c:⅓ cup Greek yogurt, small handful dill (chopped), 1 clove garlic (grated), squeeze of lemon, salt",
  'ee.mu': "p:1 cup sliced mushrooms, ½ onion, ½ cup stock, 3 tbsp light sour cream, pinch of nutmeg",
  'ee.bt': "c:1 small cooked beet (grated), 1 tsp prepared horseradish, 1 tsp vinegar, pinch of sugar, salt",
  'ee.ad': "m:½ roasted red pepper, 2 cloves garlic, 1 tsp paprika, ½ tsp coriander, small handful cilantro, 1 tsp vinegar, salt, blended",
  'ee.ga': "r:2 cloves garlic (grated), 1 tsp marjoram, ½ tsp caraway seeds, salt",
  'ee.le': "s:1 onion, 2 peppers (sliced), 2 tomatoes, 1 tsp sweet paprika",

  'nd.dm': "c:1 tbsp Dijon, 1 tsp honey, 1 tsp vinegar, small handful dill (chopped), 2 tbsp Greek yogurt",
  'nd.hr': "c:⅓ cup Greek yogurt, 1 tsp prepared horseradish, juice of ½ lemon, 1 tbsp chopped chives",
  'nd.lg': "c:2 tbsp cranberry sauce, pinch of allspice",
  'nd.cu': "c:½ cucumber (sliced thin), 2 tbsp vinegar, 1 tsp sugar, small handful dill, salt",
  'nd.bd': "p:juice of ½ lemon, small handful dill (chopped), 1 tbsp capers, swirled into the pan juices",
  'nd.ju': "r:½ tsp thyme, ½ tsp chopped rosemary, ½ tsp crushed black pepper, salt",

  'tw.tc': "s:2 tbsp soy sauce, 2 tbsp mirin, 4 cloves garlic, 3 slices ginger, big handful basil",
  'tw.lr': "s:3 tbsp soy sauce, 1 tbsp mirin, 1 tsp sugar, ½ tsp five-spice, 2 shallots (sliced), ½ cup water",
  'tw.sp': "r:½ tsp white pepper, ½ tsp five-spice, ½ tsp salt, 1 tbsp cornstarch ++ p:handful basil and 2 cloves garlic (sliced), tossed in the hot pan for the last 30 seconds",
  'tw.ga': "c:2 tbsp soy sauce, 1 tsp sugar and 1 tsp cornstarch (simmered together until thick), 2 cloves garlic (grated)",
  'tw.pm': "c:1 cucumber (thinly sliced), 2 tbsp rice vinegar, 1 tsp sugar, 1 red chili, salt, left 10 min",
  'tw.sh': "f:1 tbsp hoisin, 1 tsp peanut butter, 1 tsp fish sauce, 1 tbsp soy sauce, ½ tsp chili flakes, 2 tbsp water",

  'ar.ch': "c:big handful parsley, 1 tsp dried oregano, 2 cloves garlic, 2 tbsp red wine vinegar, pinch of chili flakes, 2 tbsp water, salt, finely chopped",
  'ar.cr': "c:1 tomato, ¼ onion and ¼ pepper (all finely diced), 1 tbsp red wine vinegar, salt",
  'ar.rc': "c:1 tsp smoked paprika, ½ tsp chili flakes, 2 cloves garlic, small handful parsley, 2 tbsp red wine vinegar, 2 tbsp water, salt",
  'ar.go': "r:2 cloves garlic (grated), 1 tsp dried oregano, ½ tsp chili flakes, coarse salt",
  'ar.ma': "p:½ onion (sliced), ½ cup red wine, ¼ cup stock, ½ tsp thyme",
  'ar.lh': "m:juice of 1 lemon, 2 cloves garlic, 1 tsp oregano, small handful parsley, salt",

  'cv.ha': "s:2 tomatoes, 3 scallions, ½ onion, 1 clove garlic, ½ tsp cumin, salt",
  'cv.aj': "c:small handful cilantro, 2 scallions, 1 jalapeño, 2 tbsp vinegar, 2 tbsp water, salt, finely chopped",
  'cv.gu': "c:½ avocado, small handful cilantro, small handful parsley, ½ green pepper, 1 tbsp vinegar, 1 clove garlic, salt, blended",
  'cv.cg': "m:1 tsp cumin, 2 cloves garlic, ½ tsp paprika, 1 tbsp vinegar, salt",
  'cv.ro': "c:2 tbsp light mayo, 2 tbsp Greek yogurt, 1 tbsp ketchup, squeeze of lime",
  'cv.pl': "g:1 tbsp brown sugar, juice of 1 lime, 1 clove garlic, 1 tsp soy sauce",

  'wa.pn': "s:1½ tbsp peanut butter, ½ onion, 1 tomato, 1 tsp grated ginger, 1 clove garlic, ½ tsp chili flakes, ¾ cup stock",
  'wa.su': "r:1 tbsp ground roasted peanuts, ½ tsp ginger powder, ½ tsp paprika, ½ tsp cayenne, ½ tsp garlic powder, salt",
  'wa.ye': "m:juice of 1 lemon, 1 onion (sliced), 1 tbsp Dijon, 1 clove garlic, salt ++ p:the marinade onions, cooked down 10 min with ¼ cup stock",
  'wa.tp': "s:2 tomatoes, 1 red pepper, ½ onion, ½ jalapeño (or a little habanero), 1 clove garlic, 1 tsp curry powder, ½ tsp thyme, blended",
  'wa.sh': "c:1 tbsp chili crisp",
  'wa.kp': "r:1 tsp grated ginger, ½ tsp cayenne, pinch of nutmeg, salt",

  'lk.bl': "s:1 tbsp curry powder (toasted 1 min in a dry pan), ½ onion, 2 cloves garlic, 1 tsp grated ginger, 1 bay leaf, 1 tsp lime juice, ¾ cup light coconut milk",
  'lk.dv': "f:1 tbsp ketchup, 1 tsp chili flakes, 1 tsp soy sauce, 1 tsp vinegar, ½ onion, 1 pepper (in chunks)",
  'lk.ps': "c:3 tbsp shredded coconut (unsweetened), ½ tsp chili flakes, ¼ red onion, juice of ½ lime, salt",
  'lk.ky': "s:½ cup light coconut milk, ½ onion, 1 green chili, ½ tsp turmeric, 1 bay leaf, 1 clove garlic",
  'lk.lm': "c:¼ red onion, ½ tsp chili flakes, juice of ½ lime, pinch of salt, pounded together",
  'lk.pp': "s:1 tsp crushed black pepper, ½ onion, 2 cloves garlic, 1 bay leaf, ½ tsp turmeric, ½ cup stock",

  'qc.mm': "g:1 tbsp maple syrup, 1 tbsp Dijon, 1 tsp cider vinegar",
  'qc.tp': "r:½ tsp cinnamon, ¼ tsp ground cloves, ½ tsp dried savory or thyme, ½ tsp onion powder, salt and pepper",
  'qc.rt': "p:1 cup stock, 1 tbsp ketchup, 1 tsp Worcestershire, ½ tsp onion powder, ¼ tsp paprika, pinch of ground cloves, 1 tbsp cornstarch in 2 tbsp water",
  'qc.ci': "p:½ cup apple cider or apple juice, 1 shallot (minced), 1 tsp Dijon, ½ tsp thyme, 2 tbsp light cream",
  'qc.bl': "c:½ cup blueberries (frozen are fine), 1 tsp maple syrup and 1 tsp balsamic vinegar, simmered 5 min",
  'qc.mo': "r:1½ tsp Montreal steak spice",
  'qc.bo': "p:1 onion (sliced), ½ cup blonde beer, 1 tsp Dijon, ½ tsp thyme",
  'qc.mc': "p:1 cup sliced mushrooms, 1 shallot (minced), ½ cup stock, 2 tbsp light cream, ½ tsp thyme",
  'qc.mg': "g:1 tbsp maple syrup, 1 tbsp soy sauce, 2 cloves garlic (grated), 1 tsp cider vinegar",
  'hu.pk': "s:1 onion (chopped), 1 tbsp sweet paprika, ½ red pepper, 1 tomato, ¾ cup stock, 3 tbsp light sour cream stirred in at the end",
  'hu.gu': "s:1 onion (chopped), 1 tbsp sweet paprika, 1 tsp caraway seeds, 1 clove garlic, 1 tbsp tomato paste, 1 cup stock",
  'hu.le': "s:2 peppers (sliced), 1 onion (sliced), 2 tomatoes, 1 tsp paprika, salt",
  'hu.sp': "r:1½ tsp smoked paprika, 2 cloves garlic (grated), ½ tsp caraway seeds, salt",
  'hu.sd': "c:⅓ cup light sour cream, 1 tbsp chopped dill, squeeze of lemon, salt",
  'hu.mj': "m:1 tsp marjoram, 2 cloves garlic (grated), 1 tbsp vinegar, salt and pepper",
  'hu.hp': "r:1 tsp paprika, ¼ tsp cayenne, ½ tsp garlic powder, salt",
  'hu.tk': "p:½ onion (sliced), ½ cup white wine, 1 tsp paprika, ½ tsp marjoram, ½ cup stock",
  'ge.bz': "c:2 tbsp ground walnuts (from the fat allowance), 1 clove garlic, ½ tsp coriander, pinch of paprika, 1 tsp vinegar, 3 tbsp water, salt",
  'ge.tk': "c:2 tbsp plum jam, 1 tbsp red wine vinegar, 1 clove garlic, small handful cilantro, pinch of chili flakes, salt",
  'ge.aj': "c:1 jarred roasted red pepper, 1 clove garlic, ½ tsp chili flakes, ½ tsp coriander, small handful cilantro, salt, blended",
  'ge.ks': "r:½ tsp each coriander, marjoram, dried dill and paprika, salt and pepper",
  'ge.ck': "s:big handful tarragon (chopped), 4 scallions, ½ cup white wine, ½ cup stock, small handful cilantro",
  'ge.sk': "p:4 cloves garlic (grated), ⅓ cup milk, ¼ cup stock, salt",
  'ge.gh': "c:small handful each cilantro, parsley and dill, 2 cloves garlic, juice of ½ lemon, salt, chopped",
  'bk.ce': "r:1 tsp paprika, ½ tsp garlic powder, ½ tsp black pepper, salt (mix into ground meat, or rub on)",
  'bk.av': "c:2 jarred roasted red peppers, 1 clove garlic, 1 tsp red wine vinegar, ½ tsp paprika, salt, blended",
  'bk.kj': "c:3 tbsp light cream cheese, 2 tbsp Greek yogurt, pinch of salt, whipped smooth",
  'bk.sh': "c:1 tomato, ½ cucumber, ½ pepper and ¼ red onion (diced), 1 tbsp red wine vinegar, small handful parsley, salt",
  'bk.pp': "s:2 peppers (sliced), 1 onion (sliced), 1 tbsp paprika, 1 tomato, ½ cup stock",
  'bk.ta': "c:⅓ cup Greek yogurt, ¼ cucumber (grated), 1 clove garlic, 1 tsp chopped dill, salt",
  'bk.pl': "r:½ onion (grated), 1 tsp paprika, 1 clove garlic (grated), salt and pepper (mix into ground meat, or rub on)",
  'bk.lo': "m:juice of 1 lemon, 1 tsp oregano, 2 cloves garlic (grated), salt",
  'bn.bs': "s:1 onion (sliced), ¾ cup brown ale or stock, 1 tsp Dijon, 1 bay leaf, ½ tsp thyme, 1 tsp brown sugar",
  'bn.mu': "p:1 tbsp Dijon, ⅓ cup stock, 2 tbsp light cream",
  'bn.ws': "p:2 shallots (minced), ½ cup white wine, small handful parsley",
  'bn.an': "c:2 tbsp light mayo, 1 tbsp Greek yogurt, 1 tsp tomato paste, ½ jarred roasted red pepper (chopped), squeeze of lemon",
  'bn.sa': "c:2 tbsp light mayo, 1 tbsp Greek yogurt, 1 tsp sriracha",
  'bn.lc': "p:1 leek (sliced), ⅓ cup stock, 2 tbsp light cream, pinch of nutmeg",
  'bn.ck': "c:3 tbsp ketchup, 1 tsp curry powder, 1 tsp honey",
  'bn.ag': "g:2 tbsp apple sauce, 1 tsp honey, 1 tsp cider vinegar, ½ tsp Dijon",
  'kh.ll': "m:2 tbsp soy sauce, 1 tbsp oyster sauce, 1 tsp sugar, 2 cloves garlic ++ c:juice of 1 lime, ½ tsp black pepper, pinch of salt",
  'kh.am': "s:1 stalk lemongrass, 1 tsp grated ginger, ½ tsp turmeric, 2 cloves garlic and 1 shallot (blended), ¾ cup light coconut milk, 1 tsp fish sauce, 1 tsp sugar, zest of ½ lime",
  'kh.kr': "m:1 stalk lemongrass, 2 cloves garlic, 1 tsp grated ginger, ½ tsp turmeric, 1 tsp fish sauce, 1 tsp sugar, blended",
  'kh.pg': "f:1 tsp crushed black pepper, 3 cloves garlic, 1 tbsp oyster sauce, 1 tsp fish sauce, 1 tsp sugar, 2 tbsp water",
  'kh.cg': "g:1 tbsp sugar melted to amber in a dry pan, then 1 tbsp fish sauce, 1 tbsp grated ginger and 3 tbsp water",
  'kh.tt': "c:2 tbsp fish sauce, 2 tbsp lime juice, 1 tbsp sugar, 3 tbsp water, 1 clove garlic, 1 chili",
  'kh.ss': "b:3 cups stock, juice of 2 limes, 1 tomato, 1 stalk lemongrass, 1 tbsp fish sauce, 1 tsp sugar",
  'kh.lb': "c:juice of 1 lime, handful basil, handful mint, 1 tbsp fish sauce, 1 tsp sugar, 1 chili, chopped and stirred together",
  'lo.lb': "c:juice of 2 limes, 1 tbsp fish sauce, 1 tbsp raw jasmine rice (toasted in a dry pan and crushed), 2 shallots (sliced), handful mint, handful cilantro, ½ tsp chili flakes",
  'lo.jw': "c:2 tomatoes and 1 shallot charred in a dry pan, 1 clove garlic, 1 tbsp fish sauce, juice of ½ lime, ½ tsp chili flakes, blended",
  'lo.lg': "m:1 stalk lemongrass (minced), 3 cloves garlic, 1 tbsp fish sauce, 1 tbsp oyster sauce, 1 tsp sugar",
  'lo.dl': "s:1 stalk lemongrass, 1 cup stock, big handful dill, 2 scallions, 1 tsp fish sauce, 1 chili",
  'lo.gl': "c:1 tbsp grated ginger, juice of 1 lime, 1 tbsp fish sauce, 1 tsp sugar, 1 chili",
  'lo.cl': "c:juice of 1 lime, 2 cloves garlic, 1 chili, 1 tbsp fish sauce, 1 tsp sugar, handful cilantro",
  'bm.tc': "s:1 onion (chopped), 3 cloves garlic, 1 tsp ginger, 1 tsp paprika, ½ tsp turmeric, 2 tomatoes, ½ cup water, 1 tbsp fish sauce",
  'bm.gl': "c:2 tbsp grated ginger, juice of 1 lime, 1 tbsp fish sauce, 1 tbsp toasted sesame seeds, 1 tsp sugar",
  'bm.tg': "m:1 tsp turmeric, 3 cloves garlic (grated), 1 tsp paprika, 1 tsp fish sauce, salt",
  'bm.ct': "s:1 onion (chopped), 2 cloves garlic, 1 tsp ginger, 1 tsp paprika, ½ tsp turmeric, ¾ cup light coconut milk, ½ cup stock, 1 tsp fish sauce",
  'bm.cg': "c:1 tbsp chili crisp, 1 tsp soy sauce, 1 tsp rice vinegar",
  'bm.st': "s:2 tomatoes (chopped), 3 cloves garlic, 1 tsp paprika, 1 tbsp soy sauce, 1 tsp sugar, 2 tbsp water",
  'bm.lo': "c:½ red onion (thinly sliced), juice of 1 lime, handful cilantro, 1 tsp fish sauce, pinch of chili flakes",
  'bm.ms': "s:1 onion (chopped), 3 cloves garlic, 1 tsp ginger, 1 tsp garam masala, ½ tsp turmeric, 1 tomato, ½ cup water",
  'np.ac': "c:2 tomatoes (charred in a dry pan), 1 tbsp toasted sesame seeds, 1 clove garlic, 1 tsp ginger, ½ tsp cumin, ½ tsp chili flakes, juice of ½ lemon, small handful cilantro, blended",
  'np.se': "m:2 tbsp Greek yogurt, 1 tsp cumin, 1 tsp coriander, ½ tsp turmeric, ½ tsp chili powder, 2 cloves garlic, 1 tsp ginger, juice of ½ lemon",
  'np.jh': "b:3 cups stock, 2 tomatoes, 1 tsp cumin, ½ tsp turmeric, 1 tsp ginger, 2 cloves garlic, ½ tsp chili flakes",
  'np.cs': "f:1 tbsp soy sauce, 1 tbsp ketchup, 1 tsp chili flakes, 2 cloves garlic, 1 tsp ginger, 1 pepper and ½ onion (in chunks)",
  'np.cu': "s:1 onion (chopped), 2 cloves garlic, 1 tsp ginger, 1 tsp cumin, 1 tsp coriander, ½ tsp turmeric, 1 tomato, ½ cup water",
  'np.gg': "m:1 tbsp grated ginger, 3 cloves garlic (grated), 1 tbsp soy sauce, salt",
  'np.lm': "c:1 tsp mustard seeds (popped in a hot dry pan), ½ tsp turmeric, juice of 1 lemon, ½ tsp chili flakes, salt",
  'af.ko': "s:1 onion (chopped), 2 cloves garlic, 1 tsp ginger, 1 tsp coriander, ½ tsp turmeric, 1 tomato, 3 tbsp Greek yogurt, ½ cup water",
  'af.cs': "c:1 cup cilantro, 1 jalapeño, 1 clove garlic, juice of 1 lemon, 2 tbsp water, salt, blended",
  'af.ym': "c:⅓ cup Greek yogurt, 1 tsp dried mint, 1 clove garlic (grated), salt",
  'af.kb': "m:2 tbsp Greek yogurt, 1 tsp coriander, ½ tsp cumin, ½ tsp black pepper, 1 clove garlic, juice of ½ lemon, salt",
  'af.sb': "s:4 cups spinach (chopped), 1 onion (chopped), 2 cloves garlic, 1 tsp coriander, ½ tsp turmeric, ½ cup water",
  'af.tc': "s:2 tomatoes, 1 pepper (chopped), ½ onion, 1 tsp coriander, ½ tsp chili flakes, salt",
  'af.co': "r:½ tsp ground cardamom, ½ tsp cumin, ½ onion (grated), salt and pepper",
  'uz.cg': "r:1½ tsp cumin, 2 cloves garlic (grated), ½ tsp black pepper, ½ tsp paprika, salt",
  'uz.lg': "s:1 pepper (sliced), ½ onion, 1 tomato, 2 cloves garlic, 1 tbsp tomato paste, 1 tsp cumin, ½ tsp chili flakes, 1 tbsp soy sauce, ¾ cup stock",
  'uz.sh': "m:1 onion (grated), 2 tbsp vinegar, 1 tsp cumin, ½ tsp coriander, salt ++ c:½ red onion (sliced) with small handful dill and a splash of vinegar",
  'uz.ac': "c:2 tomatoes, ½ red onion (thinly sliced), ½ tsp chili flakes, small handful dill, salt",
  'uz.dy': "c:⅓ cup Greek yogurt, 1 tbsp chopped dill, 1 clove garlic (grated), salt",
  'uz.cc': "m:1 tsp coriander, ½ tsp chili flakes, 2 cloves garlic, juice of ½ lemon, salt",
  'uz.gv': "f:2 tbsp soy sauce, 1 tbsp rice vinegar, 3 cloves garlic, ½ tsp chili flakes, 1 tsp sugar",
  'ey.dk': "r:1 tbsp sesame seeds, 1 tsp coriander, 1 tsp cumin, ½ tsp black pepper, salt (press onto the protein)",
  'ey.kt': "s:1 cup tomato sauce, 2 cloves garlic, 1 tsp cumin, ½ tsp chili flakes, 1 tbsp vinegar",
  'ey.dq': "c:2 cloves garlic (grated), 2 tbsp vinegar, ½ tsp cumin, 3 tbsp water, salt",
  'ey.tg': "c:2 tbsp tahini, juice of ½ lemon, 1 clove garlic (grated), salt, water to loosen",
  'ey.cc': "m:1 tsp cumin, 1 tsp coriander, 2 cloves garlic, juice of 1 lemon, salt",
  'ey.gh': "c:small handful each parsley, cilantro and dill, 1 clove garlic, juice of ½ lemon, ½ tsp cumin, salt, blended",
  'ey.sy': "r:1 tsp cumin, ½ tsp turmeric, ½ tsp paprika, salt ++ p:1 onion (sliced), browned slowly in the pan 10 min",
  'za.br': "r:1 tsp coriander, 1 tsp paprika, ½ tsp garlic powder, ½ tsp brown sugar, ½ tsp black pepper, salt",
  'za.pp': "m:1–2 red chilies, 2 cloves garlic, juice of 1 lemon, 1 tsp paprika, ½ tsp oregano, 1 tbsp vinegar, salt, blended",
  'za.ck': "s:1 onion, 1 pepper, 1 carrot (grated), 1 clove garlic, 1 tsp curry powder, 1 cup crushed tomatoes, ½ tsp chili flakes",
  'za.so': "m:1 tsp curry powder, 1 tbsp apricot jam, 1 tbsp vinegar, ½ onion (grated), 1 clove garlic, salt",
  'za.tc': "c:2 tbsp ketchup, 1 tbsp mango chutney, 1 tsp Worcestershire, ¼ onion (minced), 1 tsp vinegar",
  'za.cm': "s:1 onion (chopped), 2 cloves garlic, 1 tsp ginger, 1 tbsp curry powder, ½ tsp cinnamon, 1 tomato, ½ cup stock, 1 tsp apricot jam",
  'za.gh': "c:2 cloves garlic, handful parsley, juice of ½ lemon, 1 tsp Dijon, salt, chopped",
  'cu.mj': "m:juice of 1 orange, juice of 1 lime, 4 cloves garlic, 1 tsp cumin, 1 tsp oregano, salt",
  'cu.rv': "s:1 onion, 1 pepper (sliced), 2 cloves garlic, 1 cup tomato sauce, 1 tsp cumin, ½ tsp oregano, 1 bay leaf, 2 tbsp white wine or vinegar",
  'cu.pi': "s:1 onion, 1 pepper (chopped), 2 cloves garlic, 1 cup tomato sauce, 1 tsp cumin, 8 green olives, 1 tbsp raisins, 1 tbsp capers",
  'cu.sf': "s:1 onion, 1 pepper, 3 cloves garlic, 2 tomatoes, 1 tsp cumin, ½ tsp oregano, a splash of vinegar",
  'cu.oc': "g:juice of 1 orange, 1 tsp honey, 2 cloves garlic, ½ tsp cumin, reduced 3 min",
  'cu.gm': "c:handful cilantro, 2 cloves garlic, juice of 2 limes, ½ tsp cumin, salt, blended",
  'cu.co': "c:½ red onion (thinly sliced), juice of 1 orange, juice of 1 lime, salt, left 10 min",
  'cl.pb': "c:small handful cilantro, 1 tomato, ¼ onion, ½ jalapeño, 1 clove garlic (finely chopped), 1 tbsp red wine vinegar, salt",
  'cl.mk': "r:1 tsp smoked paprika, ½ tsp chili flakes, ½ tsp coriander, salt",
  'cl.cp': "c:2 tomatoes, 1 clove garlic, small handful cilantro, ½ jalapeño, salt, crushed together",
  'cl.pp': "p:4 cloves garlic (sliced), ½ tsp chili flakes, juice of ½ lemon, small handful parsley",
  'cl.pn': "r:1 tsp cumin, 1 tsp paprika, ½ tsp oregano, salt ++ p:1 onion (chopped), softened in the pan 8 min",
  'cl.sv': "c:handful parsley, 2 scallions, juice of 1 lemon, salt, chopped",
  'il.zh': "c:1 cup cilantro, 1 jalapeño, 1 clove garlic, ½ tsp cumin, ½ tsp coriander, juice of ½ lemon, 2 tbsp water, salt, blended",
  'il.am': "c:2 tbsp mango chutney, ½ tsp turmeric, juice of ½ lemon, pinch of chili flakes",
  'il.th': "c:2 tbsp tahini, juice of ½ lemon, small handful parsley, 1 clove garlic, salt, water to loosen",
  'il.hw': "r:1 tsp cumin, ½ tsp turmeric, ½ tsp black pepper, ¼ tsp ground cardamom, salt",
  'il.sk': "s:1 onion, 1 pepper, 2 cloves garlic, 1 can (14 oz) crushed tomatoes, 1 tsp paprika, 1 tsp cumin, pinch of chili flakes",
  'il.cr': "s:3 cloves garlic, 1 tbsp tomato paste, 1 tsp paprika, ½ tsp cumin, ½ tsp chili flakes, juice of ½ lemon, ½ cup water, small handful cilantro",
  'il.is': "c:½ cucumber, 1 tomato and ¼ red onion (finely diced), small handful parsley, juice of ½ lemon, salt",
  'bf.sw': "r:1 tsp cumin, ½ tsp chili powder, salt ++ c:3 tbsp salsa, hot sauce to taste",
  'bf.me': "c:1 tomato (diced), ½ tsp oregano, squeeze of lemon, salt",
  'bf.hb': "r:1 tbsp chopped chives, 1 tbsp chopped dill, black pepper, salt",
  'bf.ev': "r:1½ tsp everything-bagel seasoning",
  'bf.sk': "s:½ onion, 1 pepper, 2 cloves garlic, 1 tsp cumin, 1 tsp paprika, pinch of chili, 1 can (14 oz) crushed tomatoes (the eggs or protein cook in it, covered, 5–7 min)",
  'bf.pe': "c:1 tbsp basil pesto",
  'bf.hs': "c:your favourite hot sauce",
  'bf.gc': "c:½ cup canned green chiles, ¼ onion, 1 clove garlic, juice of ½ lime, salt, blended",
  'bf.cp': "c:1 tomato (sliced), handful basil, 1 tsp balsamic glaze",

  'sl.cs': "c:⅓ cup Greek yogurt, 1 tbsp grated parmesan, 1 tsp Dijon, 1 anchovy or 1 tsp Worcestershire, 1 clove garlic, juice of ½ lemon, a splash of water, pepper",
  'sl.as': "c:2 tbsp soy sauce, 2 tbsp rice vinegar, 1 tsp sesame oil, 1 tsp honey, 1 tsp grated ginger",
  'sl.sw': "c:3 tbsp salsa, juice of 1 lime, ½ tsp cumin, 2 tbsp Greek yogurt, salt",
  'sl.gd': "c:⅓ cup Greek yogurt, handful each basil, parsley and chives, 1 tsp tarragon, 1 anchovy (optional), juice of ½ lemon, 1 clove garlic, a splash of water, blended",
  'sl.bv': "c:2 tbsp balsamic vinegar, 1 tsp Dijon, 1 tsp honey, 1 tbsp water, salt and pepper (oil from the fat allowance)",
  'sl.lh': "c:juice of 1 lemon, 1 tsp Dijon, 1 tbsp chopped herbs (parsley, dill, chives), 1 tsp honey, salt and pepper",
  'sl.hm': "c:1 tbsp Dijon, 1 tbsp honey, 2 tbsp cider vinegar, 1 tbsp water, salt",
  'sl.mg': "c:1 tbsp white miso, 1 tsp grated ginger, 2 tbsp rice vinegar, 1 tsp honey, 1 tbsp water",
  'sl.ch': "c:big handful parsley, 2 cloves garlic, 2 tbsp red wine vinegar, ½ tsp oregano, pinch of chili flakes, 2 tbsp water, salt",
  'sl.gv': "c:2 tbsp red wine vinegar, juice of ½ lemon, 1 tsp oregano, 1 clove garlic, 1 tsp Dijon, salt and pepper",
  'sl.ps': "c:3 tbsp Greek yogurt, 1 tbsp cider vinegar, 1 tsp honey, 1 tsp poppy seeds, ½ tsp Dijon, a splash of milk",
};

/* ---------- proteins: how to cook, and minutes ---------- */

const COOK: Record<string, [string, number]> = {
  ch: ['Pound to an even thickness, pat dry and season. Sear in a hot pan 5–6 min per side (or bake at 425°F / 220°C for 18–22 min) until 165°F / 74°C inside. Rest 5 min, then slice.', 25],
  ct: ['Pat dry and season. Sear smooth side down 6 min, flip and cook 5–6 min more (or roast at 425°F / 220°C for 20–25 min) until 175°F / 80°C inside. Rest 5 min, then slice.', 25],
  cs: ['Brown in a pan over medium heat 8–10 min, turning, until cooked through (165°F / 74°C). Slice into coins.', 12],
  tk: ['Brown in a hot pan 7–8 min, breaking it up, until no pink remains. Drain any fat.', 10],
  ts: ['Brown in a pan over medium heat 8–10 min, turning, until cooked through. If the plan allows eggs, scramble them in the same pan for 2 min.', 12],
  st: ['Take it out of the fridge 20 min ahead, pat dry and season well. Sear in a very hot pan 3–4 min per side for medium-rare (130°F / 54°C), 5 for medium. Rest 5 min, slice thinly against the grain.', 15],
  be: ['Brown in a hot pan 6–8 min, breaking it up, until no pink remains. Drain the fat.', 10],
  bi: ['Bison is very lean: brown over medium heat 5–6 min, breaking it up, and stop as soon as the pink is gone.', 8],
  po: ['Season and sear on all sides 4 min, then roast at 425°F / 220°C for 12–15 min until 145°F / 63°C. Rest 5 min, slice into medallions.', 22],
  gp: ['Brown in a hot pan 7–8 min, breaking it up, until no pink remains. Drain the fat.', 10],
  pc: ['Pat dry and season. Sear in a hot pan 4–5 min per side until 145°F / 63°C. Rest 5 min.', 12],
  la: ['Leg steaks: sear 3–4 min per side for medium, rest 5 min and slice. Ground lamb: brown 7–8 min, breaking it up, and drain the fat.', 12],
  sh: ['Peel and devein if needed, pat dry and season. Cook in a hot pan 1–2 min per side, just until pink and curled.', 6],
  sc: ['Pat very dry, pull off the small side muscle and season. Sear in a very hot pan without moving them, 2 min per side, until golden.', 6],
  mu: ['Scrub and pull off the beards; throw away any that stay open when tapped. Steam in a covered pan with a splash of water or wine 4–6 min until they open (throw away any that don\'t).', 10],
  sq: ['Slice the tubes into rings and pat dry. Cook in a very hot pan 1–2 min only; longer turns it rubbery.', 5],
  sa: ['Pat dry and season. Roast skin side down at 425°F / 220°C for 10–12 min, or sear skin side down 4 min and flip for 2–3, until it flakes.', 14],
  ss: ['No cooking: tear into pieces and add at the end. If the plan allows eggs, soft-scramble them over low heat 3 min.', 3],
  co: ['Pat dry and season. Bake at 400°F / 200°C for 10–12 min, or sear 3–4 min per side, until it flakes easily (145°F / 63°C).', 12],
  ti: ['Pat dry and season. Sear 2–3 min per side, or bake at 400°F / 200°C for 8–10 min, until it flakes.', 10],
  ha: ['Pat dry and season. Sear 4 min, flip and cook 3–4 min more (or bake at 400°F / 200°C for 12–15 min) until it just flakes.', 12],
  tr: ['Pat dry and season. Sear skin side down 4 min until crisp, then flip for 1–2 min, until it flakes.', 8],
  tu: ['Steak: sear in a very hot pan 1–2 min per side, leaving the middle pink, then slice. Canned: drain well and flake.', 5],
  mm: ['Pat dry and season. Sear or grill 3–4 min per side until opaque and flaking.', 10],
  to: ['Press 15 min between towels, then cut into cubes or slabs. Toss with 1 tsp cornstarch and pan-fry 8–10 min (or air-fry at 400°F / 200°C for 12–15 min), turning, until golden.', 25],
  te: ['Slice, simmer in water 10 min to soften the bitterness, pat dry and pan-fry 3–4 min per side until browned.', 18],
  pa: ['Cut into cubes and sear 2 min per side until golden; add to the sauce at the very end so it stays soft.', 6],
  eg: ['Fried: 3–4 min in a lightly oiled pan. Soft-boiled: 6½ min in boiling water, then cold water. Scrambled or in an omelette: whisk and cook over low heat, stirring, 3–4 min.', 8],
};

/** For ideas saved before the combiner: guess the protein from its text. */
const PROTEIN_GUESS: [RegExp, string][] = [
  [/thigh/i, 'ct'], [/chicken sausage/i, 'cs'], [/chicken/i, 'ch'], [/turkey sausage|turkey bacon/i, 'ts'], [/turkey/i, 'tk'],
  [/steak|sirloin|flank/i, 'st'], [/bison/i, 'bi'], [/beef/i, 'be'], [/pork chop/i, 'pc'], [/ground pork/i, 'gp'], [/pork/i, 'po'],
  [/lamb/i, 'la'], [/shrimp|prawn/i, 'sh'], [/scallop/i, 'sc'], [/mussel/i, 'mu'], [/squid|calamari/i, 'sq'], [/smoked salmon/i, 'ss'],
  [/salmon/i, 'sa'], [/cod|haddock/i, 'co'], [/halibut/i, 'ha'], [/trout/i, 'tr'], [/tuna/i, 'tu'], [/mahi/i, 'mm'],
  [/white fish|tilapia|sole|fish/i, 'ti'], [/tempeh/i, 'te'], [/tofu/i, 'to'], [/paneer/i, 'pa'], [/egg/i, 'eg'],
];

/* ---------- carbs: matched on "<dish title> <carb>" ---------- */

const CARBS: [RegExp, string, number][] = [
  [/palaw|plov/i, 'Rinse basmati. Soften a grated carrot (one for every two portions) in a little oil with ½ tsp cumin, add a small handful of raisins if you like, stir in the rice and 1.5 times its volume of salted water or stock, cover and simmer 15 min, then rest 5 min.', 25],
  [/koshari/i, 'Cook rinsed rice and brown lentils together (about 2 parts rice to 1 lentils) with twice their volume of salted water 18–20 min; boil a handful of small pasta separately and fold it in.', 25],
  [/corn bake/i, 'Blend the corn kernels (thawed if frozen) with a splash of milk and a pinch of salt into a thick purée; it bakes on top.', 5],
  [/tortilla soup/i, 'Cut corn tortillas into thin strips, toss with a few drops of oil and bake at 400°F / 200°C for 8–10 min until crisp; scatter them over the soup.', 12],
  [/crispy rice|pan-crisped/i, 'Cook the rice (day-old works best), then press it into a hot oiled non-stick pan and leave it 6–8 min until a golden crust forms; break into pieces.', 25],
  [/farofa|cornmeal/i, 'Toast coarse cornmeal in a dry pan with a little chopped onion and garlic 6–8 min, stirring, until golden and sandy.', 10],
  [/arepa/i, 'For every cup of precooked white cornmeal (masarepa), mix in 1¼ cups warm water and a pinch of salt, rest 5 min, shape into patties about 1 cm thick, cook 5 min per side in a dry pan, then 10 min in a 375°F / 190°C oven until they sound hollow.', 25],
  [/pierogi/i, 'Boil frozen pierogi until they float, 3–4 min, then crisp in a pan 2 min per side.', 10],
  [/spätzle/i, 'Boil dried spätzle as the package says (fresh: 2–3 min, until they float), drain and toss in a hot pan 2 min.', 15],
  [/crispbread/i, 'Serve straight from the pack; build on it just before eating so it stays crisp.', 0],
  [/kasha|buckwheat \(/i, 'Toast the buckwheat in a dry pan 2 min, add twice its volume of salted water, cover and simmer 15 min, then rest 5 min.', 20],
  [/potato salad/i, 'Boil baby potatoes 15–20 min until tender, slice while warm and dress with a splash of vinegar, a little mustard, chopped onion and a few spoons of hot stock.', 25],
  [/champ/i, 'Boil peeled chunks in salted water 15–18 min, drain and mash with a splash of warm milk and plenty of sliced scallions.', 25],
  [/turmeric rice|yellow rice/i, 'Rinse the rice, cook with 1.5 times its volume of water, ½ tsp turmeric per cup of rice, a bay leaf and salt, covered, 15 min; rest 5 min.', 25],
  [/glass noodles/i, 'Boil 6 min, rinse under cold water and cut into shorter lengths with scissors.', 10],
  [/day-old|fried rice|nasi goreng|chaufa/i, 'Use rice cooked earlier and chilled (or cook it now and spread it on a tray to cool 15 min); it gets stir-fried at the end.', 25],
  [/sushi rice/i, 'Rinse until the water runs clear, cook with 1.1 times its volume of water 15 min, rest 10 min covered, then fold in 1 tbsp rice vinegar with a pinch of sugar and salt.', 30],
  [/sticky rice/i, 'Soak 1 hour (or overnight), then steam 20–25 min in a cloth-lined steamer basket.', 25],
  [/arborio|risotto/i, 'Soften a little onion, add the rice and toast 1 min, then add hot stock a ladle at a time, stirring, 18–20 min until creamy and just tender.', 25],
  [/bomba|paella/i, 'Soften onion and garlic, stir in the rice with a pinch of saffron or paprika, add 2½ times its volume of hot stock and simmer without stirring 18–20 min; a last minute on high heat crisps the bottom.', 30],
  [/congee/i, 'Simmer the rice in 10 times its volume of water or stock 45–60 min, stirring now and then, until creamy.', 50],
  [/tahdig/i, 'Parboil rinsed basmati 6 min and drain. Spread a thin layer mixed with a spoon of yogurt in an oiled non-stick pot, pile the rest on top, cover with a towel-wrapped lid and cook on low 35–40 min until a golden crust forms. Flip out onto a plate.', 50],
  [/garlic (fried )?rice|silog/i, 'Fry sliced garlic (a clove or two per portion) in a little oil until golden, add cooked (ideally day-old) rice and stir-fry 3–4 min with salt.', 25],
  [/saffron rice/i, 'Soak a pinch of saffron in 2 tbsp hot water. Rinse basmati, cook with 1.5 times its volume of salted water 12 min, rest 5 min, then stir in the saffron water.', 25],
  [/coconut rice/i, 'Cook rinsed rice in half light coconut milk, half water (1.25 times its volume in all) with a pinch of salt, 15 min, then rest 10 min.', 25],
  [/tomato rice/i, 'Soften onion and garlic, stir in 1 tbsp tomato paste and the rinsed rice, add 1.5 times its volume of water or stock, cover and simmer 15 min.', 25],
  [/herbed rice|sabzi/i, 'Cook rinsed rice with 1.5 times its volume of salted water 12–15 min, then fold in a big handful of chopped parsley, dill and cilantro.', 20],
  [/vermicelli rice/i, 'Toast a handful of broken vermicelli in a little oil until golden, add rinsed rice and 1.5 times its volume of water, cover and simmer 15 min, rest 5.', 25],
  [/kidney beans|rice and peas/i, 'Simmer rinsed rice with drained kidney beans (a can for every two portions), a splash of light coconut milk, thyme and a pinch of allspice (1.5 times the rice in liquid), covered, 18 min.', 25],
  [/rice and lentils|mujaddara/i, 'Simmer brown lentils (about a third as much as the rice) 10 min, add the rinsed rice, a little cumin and 1.5 times its volume of water, cover and cook 15 min more.', 35],
  [/black beans/i, 'Cook rice with 1.5 times its volume of salted water 15 min; warm drained black beans (a can for every two portions) with garlic and a bay leaf.', 20],
  [/pulao|biryani|basmati/i, 'Rinse basmati, toast 1 min with a few whole spices (cumin seed, cardamom, bay leaf), add 1.5 times its volume of salted water, cover and simmer 12 min, rest 5 min, fluff.', 22],
  [/jasmine/i, 'Rinse, cook with 1.25 times its volume of water 12–15 min covered, rest 10 min.', 25],
  [/brown rice/i, 'Rinse and cook with twice its volume of water 40–45 min (or use pre-cooked), rest 10 min.', 45],
  [/wild rice/i, 'Simmer in plenty of salted water 40–45 min until split and chewy, then drain.', 45],
  [/rice cakes|tteok|ketupat/i, 'Soak in warm water 10 min if hard, then simmer in the sauce 5–8 min until soft and chewy.', 15],
  [/crisped rice/i, 'Press cooked rice into a thin layer on an oiled tray and bake at 425°F / 220°C for 20–25 min until crisp, then break into pieces.', 30],
  [/rice balls|onigiri/i, 'Cook short-grain rice, let it cool a little, then shape with wet, salted hands into triangles.', 30],
  [/gnocchi/i, 'Boil in salted water until they float, 2–3 min, then crisp in a pan 3–4 min.', 10],
  [/fideu|short thin noodles/i, 'Toast the noodles in a little oil until golden, add about twice their volume of hot stock and simmer 8–10 min until absorbed.', 15],
  [/orzo/i, 'Cook in salted boiling water 8–9 min (or toast in the pan and simmer in twice its volume of stock, like a pilaf), then add lemon zest.', 12],
  [/small pasta|manti/i, 'Boil in salted water until just tender, about 8 min, and drain.', 12],
  [/penne|spaghetti|linguine|rigatoni|pasta/i, 'Boil in well-salted water 1 min less than the package says, keep a mug of the pasta water, then drain and toss with the sauce and a splash of that water.', 15],
  [/soba|buckwheat noodles/i, 'Boil 4–5 min, then rinse under cold water.', 10],
  [/udon/i, 'Boil fresh udon 2–3 min (frozen, 1 min) and drain.', 5],
  [/ramen/i, 'Boil 3 min (throw away any flavour packet) and drain just before serving.', 5],
  [/yakisoba/i, 'Loosen under hot water; they finish in the pan.', 5],
  [/rice paper/i, 'Soak the vermicelli in just-boiled water 4–5 min and rinse cold. Dip each rice paper 5 seconds in warm water, fill with noodles, protein and vegetables, and roll up tight.', 15],
  [/vermicelli/i, 'Soak in just-boiled water 4–5 min (or boil 2–3), rinse cold and drain well.', 8],
  [/rice noodles|wide rice/i, 'Soak in hot water 8–10 min until pliable (don\'t boil wide ones) and drain; they finish in the pan or bowl.', 12],
  [/egg noodles|canton/i, 'Boil 3–4 min and drain.', 8],
  [/wheat noodles/i, 'Boil 4–6 min and drain.', 8],
  [/naan/i, 'Warm in a dry pan or a 350°F / 175°C oven 3–4 min.', 5],
  [/roti|paratha/i, 'Warm in a dry pan 30 seconds per side.', 3],
  [/pita|flatbread|lavash|pide|barbari|khobz/i, 'Warm in a dry pan or over a gas flame 20–30 seconds per side.', 3],
  [/tostada/i, 'Warm the shells in a 350°F / 175°C oven 3–4 min.', 5],
  [/tortilla chips/i, 'Spread on a tray and warm 3 min at 350°F / 175°C.', 5],
  [/tortilla/i, 'Warm in a dry pan 30 seconds per side and keep them wrapped in a towel.', 5],
  [/cornbread/i, 'Bake a small batch (cornmeal, flour, an egg, milk and baking powder) at 400°F / 200°C for 18–20 min, or buy it.', 25],
  [/pan con tomate|rubbed with tomato/i, 'Toast thick slices, rub them with a cut garlic clove and grated ripe tomato, and add a pinch of salt.', 8],
  [/croutons/i, 'Cube the bread, toss with a little oil and salt, and bake at 400°F / 200°C for 8–10 min until crisp.', 10],
  [/bao/i, 'Steam the buns 8–10 min (from frozen) in a lined basket.', 10],
  [/spring roll wrappers/i, 'Fill, roll tight, brush lightly with oil and bake at 425°F / 220°C for 15–18 min (or air-fry 10 min) until crisp.', 20],
  [/injera/i, 'Buy ready-made injera (Ethiopian grocers or bakeries); serve at room temperature to scoop with.', 0],
  [/buckwheat crêpe|galette/i, 'Whisk buckwheat flour, water, an egg and salt into a thin batter, rest 30 min, then cook thin crêpes 1–2 min per side in a hot pan.', 40],
  [/tapioca crepe/i, 'Spread moistened tapioca starch in a dry non-stick pan and cook 2 min until it sets into a crêpe.', 8],
  [/okonomiyaki/i, 'For every ½ cup flour, whisk in ⅓ cup water and an egg, fold in shredded cabbage, and cook pancakes 4–5 min per side over medium heat.', 15],
  [/muffin|sourdough|toast|baguette|ciabatta|roll|bun|bread/i, 'Toast or warm in a 400°F / 200°C oven 4–5 min.', 5],
  [/purée|mashed/i, 'Boil peeled chunks in salted water 15–18 min until soft, drain and mash with a splash of the cooking water or milk.', 25],
  [/baked potato/i, 'Prick and bake at 425°F / 220°C for 45–55 min (or microwave 8–10 min, then 10 min in the oven to crisp the skin).', 50],
  [/wedges|oven fries|saltado/i, 'Cut into wedges, toss with a little oil and salt, and roast at 425°F / 220°C for 30–35 min, turning once.', 35],
  [/hash|diced potatoes/i, 'Dice small, microwave 4 min (or parboil 5), then pan-fry 10–12 min until crisp.', 20],
  [/crushed|smashed/i, 'Boil whole baby potatoes 15–20 min, drain, press each one flat and roast at 425°F / 220°C for 15 min until crisp.', 35],
  [/bravas/i, 'Cube and roast at 425°F / 220°C for 30 min until crisp, then spoon over a quick spicy tomato sauce (tomato, smoked paprika, chili).', 35],
  [/sweet potato|okinawan/i, 'Cube or slice and roast at 425°F / 220°C for 25–30 min until caramelised (or bake whole 45 min).', 30],
  [/plantain/i, 'Use ripe, black-spotted plantain: slice on an angle, brush lightly with oil and bake at 425°F / 220°C for 15–20 min, flipping once.', 20],
  [/farofa|cassava flour/i, 'Toast the cassava flour in a dry pan with a little garlic 5 min, stirring, until golden and sandy.', 8],
  [/yuca/i, 'Peel, cut into chunks and remove the woody core, boil 20 min until tender, then roast or pan-crisp 10 min.', 35],
  [/potato/i, 'Halve or cube, toss with a little oil, salt and the dish\'s spices, and roast at 425°F / 220°C for 25–30 min (or boil 15 min).', 30],
  [/quinoa/i, 'Rinse, simmer with twice its volume of water 15 min, rest 5 min covered, fluff.', 20],
  [/farro/i, 'Simmer in salted water 25–30 min until chewy, then drain.', 30],
  [/bulgur|tabbouleh/i, 'Pour 1¼ times its volume of boiling water over fine bulgur and cover 15 min (coarse bulgur: simmer 12 min). For tabbouleh, mix with lots of parsley, mint, tomato and lemon.', 15],
  [/pearl couscous/i, 'Toast in a little oil 2 min, add 1¼ times its volume of water and salt, simmer 8–10 min.', 12],
  [/couscous/i, 'Pour 1¼ times its volume of boiling salted stock over the couscous, cover 5 min, fluff with a fork.', 7],
  [/freekeh/i, 'Simmer cracked freekeh with 2½ times its volume of water 20–25 min until tender.', 25],
  [/barley/i, 'Simmer pearl barley in plenty of salted water 30–35 min, then drain.', 35],
  [/lentils/i, 'Simmer French green lentils in water with a bay leaf 20–25 min until tender but whole; drain and dress with a little vinegar.', 25],
  [/oats/i, 'Simmer rolled oats in twice their volume of water or stock with salt 5 min until creamy.', 6],
  [/polenta/i, 'Whisk the polenta into 4 times its volume of simmering salted water or stock and cook, stirring, 5 min (instant) or 25–30 min (traditional).', 10],
  [/grits/i, 'Whisk into 4 times their volume of simmering water and cook 20–25 min, stirring, until thick.', 25],
  [/hominy/i, 'Rinse canned hominy; it simmers in the soup.', 15],
  [/choclo|corn kernels/i, 'Boil corn on the cob 6–8 min (frozen cobs work all year), or char corn kernels in a hot dry pan 5 min.', 12],
  [/short-grain/i, 'Rinse until the water runs clear, cook with 1.1 times its volume of water 15 min covered, then rest 10 min.', 30],
  [/rice/i, 'Rinse and cook with 1.5 times its volume of salted water, covered, 15 min; rest 5–10 min and fluff.', 25],
];

/* ---------- vegetables ---------- */

const RAW = /lime|lemon|avocado|olive|lettuce|romaine|cucumber|tomato|herb|cilantro|mint|parsley|basil|radish|arugula|mixed greens|pickle|pico|salsa|kimchi|sprouts|scallion|seaweed|mango|pineapple|raita|watercress|frisée|endive|red onion|jalapeño|pepperoncini|celery|coleslaw|cabbage|daikon|snap peas|fennel|radicchio|dill/i;
const SLOW = /beet|butternut|squash|turnip|carrot|brussels|parsnip|kohlrabi/i;
const LEAFY = /spinach|kale|chard|collard|bok choy|callaloo|water spinach|turnip greens|mustard greens|gai lan|broccoli rabe/i;
const VEG_NOTES: [RegExp, string][] = [
  [/pico de gallo/i, 'Pico de gallo: dice a tomato, a little onion, cilantro and jalapeño, with lime and salt.'],
  [/mango salsa|pineapple salsa/i, 'Fruit salsa: dice the fruit with a little red onion, cilantro, chili, lime and salt.'],
  [/pickled/i, 'Pickled vegetables: use jarred, or slice thin and cover with equal parts vinegar and water, a pinch of sugar and salt, for 20 min.'],
  [/raita/i, 'Cucumber raita: grate cucumber into a few spoons of yogurt with salt and a pinch of cumin.'],
  [/edamame/i, 'Edamame: boil frozen shelled edamame 3–4 min.'],
  [/seaweed salad|kimchi/i, 'Kimchi and seaweed salad are easiest bought ready-made.'],
];

/* ---------- putting it together, by dish format ---------- */

const SOUP = /soup|pho|ramen|pozole|saimin|caldo|congee|borscht|ajiaco/i;
const FRY = /fried rice|nasi goreng|chaufa/i;
const NOODLE_FRY = /stir-fr|lo mein|chow fun|pancit|mie goreng|yakisoba|japchae|udon/i;
const ASSEMBLE: [RegExp, string][] = [
  [/pâté chinois|shepherd/i, 'In a baking dish, layer the protein with its sauce, then the vegetables (a layer of corn is the classic), then the mashed potatoes; bake at 400°F / 200°C for 20 min until golden.'],
  [/corn bake/i, 'Spread the protein, sauce and vegetables in a baking dish, cover with the corn purée and bake at 400°F / 200°C for 20–25 min until golden.'],
  [/larb/i, 'Toss the warm protein with the sauce and herbs, and serve over the rice with the vegetables.'],
  [/arepas/i, 'Split the warm arepas, stuff them with the protein, vegetables and sauce.'],
  [/kottu/i, 'Cut the warm roti into thin strips, then stir-fry in a very hot pan with the vegetables 2 min, add the protein and sauce and toss 2 min more, chopping as you go.'],
  [/smørrebrød|crispbread|rye bread/i, 'Open-faced: spread the sauce on the bread, then pile on the protein and vegetables.'],
  [/stew/i, 'Simmer the cooked protein and the vegetables in the sauce (or a cup of stock) 10 min so it all comes together; serve with the carb.'],
  [/jollof/i, 'Fold the protein and vegetables into the jollof rice, or serve them on top.'],
  [/burrito bowl/i, 'Layer in bowls: rice, then protein and vegetables; spoon over the sauce.'],
  [/burrito/i, 'Lay a tortilla flat, add a line of carb, protein, vegetables and sauce, fold in the sides and roll up tight. Toast seam side down 1–2 min.'],
  [/quesadilla/i, 'Fill half the tortilla with protein and vegetables (and the cheese, if that is the fat), fold, and toast in a dry pan 2–3 min per side until crisp.'],
  [/enchiladas/i, 'Roll protein and vegetables in the tortillas, lay them seam side down in a dish, cover with the sauce and bake at 375°F / 190°C for 15–20 min.'],
  [/nacho/i, 'Spread the chips on a tray, add the protein (and cheese, if that is the fat), bake 5 min at 400°F / 200°C, then add the fresh vegetables and sauce.'],
  [/tacos|tostadas/i, 'Fill the warm tortillas with protein, vegetables and sauce.'],
  [/lettuce (wraps|cups)/i, 'Spoon the protein into lettuce leaves, top with vegetables and sauce, and serve the carb on the side.'],
  [/spring rolls/i, 'Roll as described above and serve the sauce for dipping.'],
  [/salad/i, 'Toss the vegetables with half the dressing, add the carb and protein, and drizzle over the rest.'],
  [/pizza|pide|manakish/i, 'Spread the sauce on the flatbread, add the protein (and cheese, if that is the fat), bake at 450°F / 230°C for 8–10 min, then add fresh vegetables.'],
  [/omelette/i, 'Whisk the eggs with salt, pour into a hot oiled pan, scatter the vegetables over and fold when just set. Serve with the toast and sauce.'],
  [/frittata/i, 'Soften the vegetables in an ovenproof pan, pour over the whisked eggs, cook 3 min on the stove, then 8–10 min at 375°F / 190°C until set.'],
  [/hash|skillet/i, 'Crisp the carb in the pan, add the vegetables and protein for 3–4 min, and top with the sauce.'],
  [/galette|crepe/i, 'Fill the crêpe with protein and vegetables, fold the edges in and warm 1 min.'],
  [/wrap|roll|dürüm|pita|gyro|banh mi|bocadillo|po'boy|sandwich|burger|sliders|bao|prego|tartine|ciabatta|muffin|pan con tomate/i, 'Build it: bread, protein, vegetables, then the sauce. Eat right away.'],
  [/risotto|paella|jambalaya|biryani|pulao|tagine|mujaddara/i, 'Fold the protein and vegetables into the rice (or serve the tagine over the couscous).'],
];

/* ---------- fat ---------- */

function fatStep(key: string | null, fat: string): string {
  const f = fat.charAt(0).toLowerCase() + fat.slice(1);
  if (!key) return `Add ${f} as the plan allows.`;
  if (key === 'nk') return `Spiced butter: melt your plan's butter with a pinch each of turmeric, cardamom and garlic (niter kibbeh-style) and cook with it.`;
  if (['oo', 'ao', 'bu', 'gh', 'nk'].includes(key)) return `Cook with ${f}: use your plan's amount in the pan for the protein and vegetables.`;
  if (key === 'so') return `Drizzle ${f} over at the end (it burns if cooked hard).`;
  if (key === 'cm') return `Stir ${f} into the sauce or the carb.`;
  if (['my', 'ta', 'cr', 'ri', 'pb'].includes(key)) return `Stir ${f} into the sauce, or spread it on.`;
  if (['pe', 'ca', 'al', 'wa', 'pi', 'pn', 'hz', 'pk', 'md', 'bn', 'ps', 'sf', 'ss'].includes(key)) return `Toast ${f} in a dry pan 2–3 min and scatter over.`;
  if (['fe', 'pm', 'mz', 'gc', 'gy', 'mc', 'cj', 'qf', 'cd', 'bc'].includes(key)) return `Crumble, grate or melt ${f} over the top.`;
  return `Top with ${f}.`;
}

/* ---------- portions ---------- */

const FRAC: Record<string, number> = { '½': 1 / 2, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 1 / 4, '¾': 3 / 4, '⅛': 1 / 8 };
const val = (t: string) => { const m = /^(\d+(?:\.\d+)?)?([½⅓⅔¼¾⅛])?$/.exec(t); return m ? Number(m[1] ?? 0) + (m[2] ? FRAC[m[2]] : 0) : 0; };
function fmt(v: number): string {
  if (v >= 10) return String(Math.round(v));
  const whole = Math.floor(v);
  const steps: [number, string][] = [[0, ''], [1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾'], [1, '']];
  const [f, ch] = steps.reduce((best, s) => (Math.abs(s[0] - (v - whole)) < Math.abs(best[0] - (v - whole)) ? s : best));
  const w = whole + (f === 1 ? 1 : 0);
  return `${w || (ch ? '' : '¼')}${ch}`;
}
const PLURAL: Record<string, string> = {
  clove: 'cloves', can: 'cans', cup: 'cups', onion: 'onions', shallot: 'shallots', tomato: 'tomatoes', tomatillo: 'tomatillos',
  pepper: 'peppers', chili: 'chilies', chipotle: 'chipotles', stalk: 'stalks', sprig: 'sprigs', lime: 'limes', lemon: 'lemons',
  orange: 'oranges', scallion: 'scallions', jalapeño: 'jalapeños', anchovy: 'anchovies', cube: 'cubes', packet: 'packets',
  pear: 'pears', avocado: 'avocados', cucumber: 'cucumbers', mango: 'mangoes', eggplant: 'eggplants', carrot: 'carrots',
  habanero: 'habaneros', leaf: 'leaves', zucchini: 'zucchini', bonnet: 'bonnets', rind: 'rinds',
};
const VAGUE: Record<string, string> = { pinch: 'pinches', handful: 'handfuls', splash: 'splashes', squeeze: 'squeezes' };

/** Scales the amounts in an ingredient line (times, temperatures and weights in parentheses stay). */
export function scaleText(s: string, f: number): string {
  if (f === 1) return s;
  const re = /(\d+(?:\.\d+)?[½⅓⅔¼¾⅛]?|[½⅓⅔¼¾⅛])(?:–(\d+[½⅓⅔¼¾⅛]?|[½⅓⅔¼¾⅛]))?/g;
  let out = '';
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const after = s.slice(re.lastIndex);
    if (/^\s*(min|h\b|hour|°|%|oz|times|second|day)/.test(after) || /\w$/.test(s.slice(0, m.index))) continue;
    const a = val(m[1]);
    const b = m[2] ? val(m[2]) : null;
    // bigger units when they come out even: 3 tsp = 1 tbsp, 8 tbsp = ½ cup
    const unit = /^ (tsp|tbsp)\b/.exec(after)?.[1];
    const big = (b ?? a) * f;
    const [div, to] = unit === 'tsp' && big >= 3 && Math.abs(big / 1.5 - Math.round(big / 1.5)) < 0.01 ? [3, 'tbsp'] : unit === 'tbsp' && big >= 8 && Math.abs(big / 4 - Math.round(big / 4)) < 0.01 ? [16, 'cup'] : [1, ''];
    out += s.slice(last, m.index) + fmt((a * f) / div) + (b != null ? '–' + fmt((b * f) / div) : '');
    last = re.lastIndex;
    if (to) { out += ' ' + (to === 'cup' && big / div > 1 ? 'cups' : to); last += unit!.length + 1; re.lastIndex = last; continue; }
    const top = b ?? a;
    if (top <= 1 && top * f > 1) {
      const words = /^((?:\s+[^\s,;()]+){1,3})/.exec(after)?.[1] ?? '';
      const parts = words.split(/(\s+)/);
      const i = parts.findIndex((w) => PLURAL[w]);
      // "1 tbsp tomato paste" and "1 tsp black pepper" measure a mass, so the noun stays singular
      const measured = parts.slice(0, Math.max(i, 0)).some((w) => /^(tsp|tbsp|cups?|g|ml)$/.test(w));
      const compound = /^(paste|flakes|powder|sauce|juice|leaves|seeds?|purée|puree|zest|oil|chips|salsa|chutney|jam)\b/.test(parts[i + 2] ?? '');
      if (i >= 0 && !measured && !compound) { parts[i] = PLURAL[parts[i]]; out += parts.join(''); last += words.length; re.lastIndex = last; }
    }
  }
  out += s.slice(last);
  const k = Math.round(f);
  return out
    .replace(/\begg white\b/g, 'egg whites')
    .replace(/\b(?:a )?(big |small )?(pinch|handful|splash|squeeze)\b/gi, (_, size: string | undefined, w: string) => `${k} ${size ?? ''}${VAGUE[w.toLowerCase()]}`);
}

/* ---------- building the recipe ---------- */

type Part = { kind: string; ing: string };
const parseSauce = (s: string): Part[] => s.split(' ++ ').map((x) => ({ kind: x.slice(0, 1), ing: x.slice(2) }));
const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function sauceText(part: Part, p: string): string {
  const i = part.ing;
  switch (part.kind) {
    case 'm': return `Mix ${i}. Coat the ${p} and leave it at least 15 min (or overnight in the fridge).`;
    case 'r': return `Mix ${i} and rub it over the ${p}.`;
    case 'g': return `Stir together ${i}. Brush or toss it onto the ${p} in the last 2–3 min of cooking, until sticky.`;
    case 'p': return `When the ${p} comes out of the pan, lower the heat and add ${i}. Simmer 2–4 min, scraping up the browned bits, until slightly thickened, then return the ${p} and coat it.`;
    case 's': return `In a pan over medium heat, cook ${i} for 8–10 min until thickened. Add the ${p} for the last few minutes so it finishes cooking in the sauce.`;
    case 'f': return `Mix ${i} in a small bowl. Pour it into the hot pan with the ${p} (and the vegetables) in the last minute and toss until glossy.`;
    case 'b': return `Simmer ${i} for 10 min.`;
    default: return `Mix ${i}, whisking or blending until smooth, and taste for salt and acid.`;
  }
}
const SAUCE_TITLE: Record<string, string> = { m: 'Marinate', r: 'Season', c: 'Make the sauce', g: 'Glaze', p: 'Pan sauce', s: 'Simmer sauce', f: 'Stir-fry sauce', b: 'Broth' };

/** The recipe for an idea, making \`portions\` portions (sauce amounts are written for two), or null if the idea no longer exists. */
export function recipeFor(id: string, portions = 2): Recipe | null {
  const f = portions / 2;
  const meal = mealFor(id);
  if (!meal) return null;
  const parts = mixParts(id);
  const title = parts?.format.title ?? meal.name;
  const pKey = parts?.proteinKey ?? PROTEIN_GUESS.find(([re]) => re.test(meal.protein))?.[1] ?? null;
  const pName = parts?.protein.name ?? (pKey ? PROTEINS[pKey]?.name : undefined) ?? 'protein';
  const sauceSpec = parts ? SAUCES[`${parts.cuisine.k}.${parts.sauce.k}`] : undefined;
  const sauce: Part[] = (sauceSpec ? parseSauce(sauceSpec) : [{ kind: 'c', ing: lc(meal.extra) }]).map((x) => ({ ...x, ing: scaleText(x.ing, f) }));
  const has = (k: string) => sauce.filter((x) => x.kind === k);
  const veg = meal.veg.split(/,\s*/).filter(Boolean);
  const carbMatch = CARBS.find(([re]) => re.test(`${title} ${meal.carb}`));
  const [cookText, cookMin] = pKey ? COOK[pKey] : ['Cook it the way you like it, until done.', 15];

  const steps: Recipe['steps'] = [];
  for (const s of [...has('m'), ...has('r')]) steps.push({ title: SAUCE_TITLE[s.kind], text: sauceText(s, pName) });
  steps.push({ title: `Carbs: ${lc(meal.carb)}`, text: carbMatch?.[1] ?? 'Cook it according to the package.' });
  for (const s of has('c')) steps.push({ title: SAUCE_TITLE.c, text: sauceText(s, pName) });

  const isSoup = SOUP.test(title) || has('b').length > 0;
  const isFry = FRY.test(title) || NOODLE_FRY.test(title);
  const raw = veg.filter((v) => RAW.test(v) && !/edamame/i.test(v));
  const cooked = veg.filter((v) => !raw.includes(v));
  const vegParts: string[] = [];
  if (raw.length) vegParts.push(`Keep raw: ${raw.join(', ').toLowerCase()}. Wash, then slice or chop.`);
  if (cooked.length) {
    const leafy = cooked.filter((v) => LEAFY.test(v));
    const slow = cooked.filter((v) => SLOW.test(v) && !LEAFY.test(v));
    const other = cooked.filter((v) => !LEAFY.test(v) && !SLOW.test(v));
    if (isSoup || isFry) vegParts.push(`Chop ${cooked.join(', ').toLowerCase()}; they go into the ${isSoup ? 'pot' : 'pan'} when you put it together.`);
    else {
      if (other.length) vegParts.push(`Cook ${other.join(', ').toLowerCase()}: sauté in a hot pan with a pinch of salt 4–6 min, or roast on a tray at 425°F / 220°C for 15–20 min.`);
      if (slow.length) vegParts.push(`Roast ${slow.join(', ').toLowerCase()} in small pieces on a tray at 425°F / 220°C for 25–35 min, until tender.`);
      if (leafy.length) vegParts.push(`Wilt ${leafy.join(', ').toLowerCase()} in the pan 1–2 min.`);
    }
  }
  for (const [re, note] of VEG_NOTES) if (veg.some((v) => re.test(v))) vegParts.push(note);
  steps.push({ title: 'Vegetables', text: vegParts.join(' ') });

  const simmer = has('s').length > 0;
  steps.push({
    title: `Protein: ${pName}`,
    text: cookText + (portions > 2 ? ' With this many portions, cook in batches (or spread on a tray in the oven) so the pan is never crowded.' : '') + (simmer ? ' If it is going into the simmer sauce, stop a few minutes early; it finishes there (raw seafood can go straight into the sauce).' : ''),
  });
  for (const s of [...has('g'), ...has('p'), ...has('s')]) steps.push({ title: SAUCE_TITLE[s.kind], text: sauceText(s, pName) });

  let together: string;
  if (has('b').length) together = 'Add the vegetables to the simmering broth for 3–4 min, then the cooked protein and carb for 1 min. Ladle into bowls.';
  else if (isSoup) together = `Bring about ${fmt(1.5 * portions)} cups of stock to a simmer (with the sauce stirred in), add the vegetables for 3–4 min, then the cooked protein and carb for 1 min. Ladle into bowls.`;
  else if (FRY.test(title)) together = 'In a very hot pan, stir-fry the vegetables 2–3 min, add the cold rice and toss 3–4 min until hot and a little crisp, then add the protein and sauce.';
  else if (isFry && /rice/i.test(meal.carb) && !/noodle/i.test(meal.carb)) together = 'In a very hot pan, stir-fry the vegetables 2–3 min, add the protein and sauce and toss 1–2 min until glossy. Serve over the rice.';
  else if (isFry) together = 'In a very hot pan, stir-fry the vegetables 2–3 min, add the noodles, protein and sauce, and toss 1–2 min until glossy.';
  else together = ASSEMBLE.find(([re]) => re.test(title))?.[1] ?? 'Plate the carb, add the protein and vegetables, and spoon over the sauce.';
  const extra = [...has('b'), ...has('f')].map((s) => sauceText(s, pName));
  steps.push({ title: 'Put it together', text: [...extra, together].join(' ') });
  if (meal.fat) steps.push({ title: 'Fat', text: fatStep(parts?.fatKey ?? null, meal.fat) });
  if (portions > 2) steps.push({ title: 'Store the portions', text: `Pack into ${portions / 2} meals for two. They keep 3–4 days in the fridge (fish and seafood 2 days); freeze any you will eat later than that. Keep the sauce and raw vegetables apart until you eat, and reheat until piping hot.` });

  const marinate = has('m').length ? 15 : 0;
  const minutes = Math.ceil((Math.max(carbMatch?.[2] ?? 20, cookMin + 10) + 10 + marinate + (portions - 2) * 2.5) / 5) * 5;
  const ingredients: Recipe['ingredients'] = [
    { label: `Protein (weigh ${portions} portions to your plan)`, items: [meal.protein] },
    { label: `Carbs (weigh ${portions} portions to your plan)`, items: [meal.carb] },
    ...(meal.fat ? [{ label: `Fat (${portions} portions of your plan’s amount)`, items: [meal.fat] }] : []),
    { label: 'Vegetables', items: veg.map((v) => v.charAt(0).toUpperCase() + v.slice(1)) },
    { label: 'Sauce and seasoning', items: sauce.map((s) => s.ing.charAt(0).toUpperCase() + s.ing.slice(1)) },
  ];
  return { meal, minutes, ingredients, steps };
}
