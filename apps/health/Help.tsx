import { HelpCommon } from '../../shared/HelpCommon';

/** Health: training, runs, meals, routine, progress. */
export function HealthHelp() {
  return (
    <main className="page help" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Health guide</h1></div>
      <p className="muted" style={{ marginTop: 0 }}>Lifting with automatic progression, runs that build distance, weekly meal ideas and your daily routine.</p>

      <h2>Train</h2>
      <ul>
        <li><strong>Training phase</strong> (top card): Hypertrophy, Strength, Endurance, Power or Deload, with its start date; it shows the week you are in.</li>
        <li><strong>My workouts</strong> is a list to pick from, not tied to days: <em>Full body</em> and <em>Mid-week</em> first. Your usual week is shown under it as a reminder only. Tap one to edit it, or <em>New workout</em>: a name and exercises with target sets × reps (a range like 8–10) and an optional starting weight (blank = suggested from your last session).</li>
        <li><strong>Add exercise</strong> searches your exercises and a free library of about 870 exercises with pictures and steps. <em>Create my own</em> makes a new one, and <em>read a machine label</em> fills the name and base weight from a photo.</li>
        <li><strong>Start</strong> a workout to log weight × reps per set, pre-filled with the suggested weight (change it any time). Each exercise shows its note (machine settings); tap it to edit it right there. It is saved as you go, so closing the app mid-workout is fine.</li>
        <li><strong>Plates instead of typing:</strong> the round plate button beside a set's weight opens the bar. Tap the plates you put on each side (45, 35, 25, 10, 5, 2.5 lb) and pick the bar (45, 35, 25, 15 or none for plate-loaded machines); the total is the bar plus both sides. Tap a plate on the bar to take it off. <em>Use</em> puts the total in the set. The bar you pick is remembered for that exercise.</li>
        <li><strong>History</strong>: every finished workout with sets, pounds lifted and duration; tap one to see or edit it.</li>
        <li><strong>Start over</strong> (bottom of Train) deletes every workout and the exercises never logged; logged ones stay so history is kept, and a snapshot is saved first.</li>
      </ul>

      <h2>Exercises and progression</h2>
      <ul>
        <li><strong>Tap any exercise</strong> for its sheet: a two-picture demonstration, how-to steps, your notes and stats (progress % of estimated one-rep max, top-set weight change, best set, chart, last five sessions).</li>
        <li><strong>Settings on the sheet:</strong> machine tags (e.g. "Smith machine", tracked apart), progression type, weight step, a picture from the library, and <em>Delete exercise</em> if it was never logged.</li>
        <li><strong>Strength (5 × 5)</strong>, never to failure: if a 6th rep is there on the last set (5-5-5-5-6), stop there; next time is +5 lb.</li>
        <li><strong>Hypertrophy (3 × 8–10)</strong>: when all three sets reach 10, next time goes up the weight step (the smallest jump on that machine; set it on the exercise's sheet). Stuck at 8-8-8: a button offers a small drop, only if you want it.</li>
        <li><strong>Starting weights.</strong> Without one, the first weight you log becomes the starting point; edit a finished workout to correct it. Pyramid and max-reps lifts (older data) are logged and charted only.</li>
        <li><strong>Per machine.</strong> Suggestions and charts compare sessions on the same machine tag.</li>
      </ul>

      <h2>Run</h2>
      <ul>
        <li><strong>Run goal</strong>: 20, 30, 45 or 60 minutes. Everything is measured as distance in that time, so the aim is to go further in the same time.</li>
        <li><strong>Start / Stop.</strong> Time, distance (km) and pace per km. A bar fills toward the goal time with "on pace for … km" against your best, and the phone beeps three times at the goal time; keep going or stop.</li>
        <li><strong>Keep the app in front.</strong> Phones pause web apps when the screen locks or another app is open. The app keeps the screen awake, the time always comes from the clock, a gap is bridged in a straight line, and reopening resumes the run.</li>
        <li><strong>Progress</strong>: best distance in the goal time and its change, kilometres this week and last week, totals, and a chart (goal distance, distance, pace or 5K-equivalent time).</li>
        <li><strong>History</strong>: tap a run for pace, kilometre splits, notes, or to delete it. <em>Add a run</em> types one in by hand (treadmill). Runs without minute-by-minute data that lasted close to the goal time are scaled to it, shown with ≈.</li>
      </ul>

      <h2>Meals</h2>
      <ul>
        <li><strong>One idea per cuisine</strong> each week for a portioned plan (52 ideas, so you can choose without refreshing), each put together fresh from an ingredient list: a protein and a carb to weigh to the plan's amounts, a sauce, a fat source and three or four vegetables, all from one cuisine. No amounts or nutrition numbers.</li>
        <li><strong>Get this week's ideas</strong> deals one idea from every cuisine, never a dish shown in the last year. Each shows its carb and vegetables; <em>More</em> opens the details. <em>New ideas</em> deals a whole new set; tap it as often as you like.</li>
        <li><strong>On each idea:</strong> <em>Swap</em> for another dish of the same cuisine, ♡ to keep it in Favourites, <em>Not for us</em> to never see that dish again (<em>Bring them back</em> at the bottom undoes it), <em>Recipe</em> for the full recipe.</li>
        <li><strong>Pick 3 for the week.</strong> Tap <em>Pick</em> on any idea or favourite. Your picks are listed at the top and stay while you tap <em>New ideas</em> as often as you like; every set you've seen this week is kept under <em>Earlier ideas this week</em>. <em>+ Our own meal</em> counts a meal of your own (or finds one of the app's dishes by name, with its recipe). With three they lock in: the tab shows just those three, each with its own <em>Portions</em> (2, 4, 6 or 8; 6 to start), and the <strong>grocery list</strong>. <em>Change picks</em> unlocks them. The meal week starts on Saturday.</li>
        <li><strong>The grocery list</strong> adds up everything the three recipes need at the portions set on each, rounded up to what you buy, by aisle: meat and fish, produce, carbs, dairy and eggs, pantry, spices. Protein and carbs are estimated from a weight per portion (150 g raw protein, 75 g dry carbs; change them under <em>Weighed amounts</em>), vegetables from typical portions, sauces from the recipes. Tap an item to tick it off. Your own meals and salt, pepper, cooking oil and water aren't listed.</li>
        <li><strong>Recipes in the app</strong>, 6 portions by default (each meal eaten three times by the two of you); <em>Portions</em> at the top switches between 2, 4, 6 and 8 and scales the sauce amounts; for one of the week's three meals it opens at, and changes, that meal's portions. An ingredient list in the order protein, carbs, fat, vegetables, sauce (protein, carbs and fat weighed to your plan per portion), then numbered steps: marinate or season, prepare the carb, make the sauce, prep or cook the vegetables, cook the protein (method, time and safe temperature), put it together, and finish with the fat; with more than two portions, a last step on storing them. With an estimated total time.</li>
        <li><strong>Easy to shop for:</strong> every recipe uses what a regular Quebec grocery store carries. Hard-to-find ingredients were swapped for easy ones (chili powder for achiote, red curry paste for tom yum or laksa paste, lime zest for lime leaves, a home spice mix for berbere, pomegranate juice for pomegranate molasses, naan for injera, potatoes for yuca), and the dish keeps its cuisine.</li>
        <li><strong>Practically endless:</strong> 52 cuisines (Italian, Mexican, Korean, Persian, Peruvian, Cajun, Ethiopian, German, Nordic, Taiwanese, West African, Sri Lankan, Québécois, Hungarian, Georgian, Cambodian, Lao, Burmese, Afghan, Egyptian, South African, Cuban, Chilean, Israeli and more) give about 31,800 dishes, and with the fat sources and vegetable mixes over 270 million combinations. Only everyday proteins: chicken, turkey, beef, pork, lamb, fish, seafood, tofu, tempeh, paneer and eggs. Ideas saved before this keep working.</li>
      </ul>

      <h2>Routine</h2>
      <ul>
        <li><strong>One step at a time</strong> through the day: tap <em>Done</em> for the next, <em>Undo last</em> to go back.</li>
        <li><strong>Edit routine</strong> changes the steps.</li>
        <li><strong>Food log</strong> (optional) keeps what you ate, by day, without targets.</li>
      </ul>

      <h2>Progress</h2>
      <ul>
        <li><strong>Running</strong>: the same run progress as the Run tab.</li>
        <li><strong>Lifting</strong>: a chart per exercise of the best estimated one-rep max per session (weight × (1 + reps ÷ 30)); max-reps lifts chart the reps.</li>
      </ul>

      <HelpCommon />
    </main>
  );
}
