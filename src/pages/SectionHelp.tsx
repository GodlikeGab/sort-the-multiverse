import { Link } from 'react-router-dom';

/** The part every guide ends with: getting around the app and what happens to your data. */
export function HelpCommon() {
  return (
    <>
      <h2>Getting around</h2>
      <ul>
        <li><strong>Section logo</strong> (top left) goes back to the home screen with the five sections.</li>
        <li><strong>Tabs</strong> along the top bar switch between the section's pages. <strong>?</strong> opens the guide for the section you are in.</li>
        <li><strong>Data</strong> (on the home screen, top right) holds backups for the whole app.</li>
        <li><strong>New version.</strong> Updates arrive the next time the app opens. If something seems old, <Link to="/data">Data</Link> → App version shows which version you have and has <em>Get the newest version</em> (your data is not touched).</li>
        <li><strong>Internet</strong> is needed for fresh data (cards, news, scores, game search, exercise pictures), not to open the app or to log anything.</li>
      </ul>

      <h2>Your data and backups</h2>
      <ul>
        <li><strong>Saved on the phone instantly.</strong> Every swipe, workout, run, meal week, game, calendar event and setting is written the moment you make it, in every section.</li>
        <li><strong>Automatic snapshots.</strong> About 20 seconds after you stop (and when you leave the app) a snapshot is kept on the phone: the latest state and one per day for five days. Deleting a project, <em>Start over</em> in Health, or restoring sets the previous state aside first. <em>Data → Snapshots on this phone</em> restores any of them.</li>
        <li><strong>Copy outside the phone.</strong> Connect GitHub once on the <Link to="/data">Data</Link> page and each snapshot is also uploaded to a secret gist in your own account. A lost or wiped phone can then be restored completely.</li>
        <li><strong>Safety rules.</strong> An empty app never uploads, and a backup written by another device is never overwritten without asking.</li>
        <li><strong>Backup file</strong> on the Data page: <em>Save backup file</em> keeps a complete copy by hand, <em>Restore from file</em> loads one.</li>
        <li><strong>Not backed up</strong> (fetched again when needed): news, scores, the exercise library and card images.</li>
      </ul>
    </>
  );
}

/** Games: lists, search, calendar, news, setup. */
export function GamesHelp() {
  return (
    <main className="page help" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Games guide</h1></div>
      <p className="muted" style={{ marginTop: 0 }}>Your library, what you are waiting for, when it comes out, and the news about it.</p>

      <h2>Library</h2>
      <ul>
        <li><strong>Four lists.</strong> Playing, Backlog, Wishlist and Completed, as tabs at the top of the Library.</li>
        <li><strong>Backlog</strong> notes why a game is there: never played, unfinished, or a replay.</li>
        <li><strong>Wishlist</strong> games get a hype level from 1 to 5.</li>
        <li><strong>Completed</strong> games keep the date you finished them and can be marked Favourite. Completions per year show on this tab once dates exist.</li>
        <li><strong>Platforms.</strong> Each game records what you own it on (Steam, PS5, Switch 2).</li>
        <li><strong>Tap a game</strong> to move it to another list, change anything, follow its news or remove it.</li>
      </ul>

      <h2>Adding a game</h2>
      <ul>
        <li><strong>Add a game</strong> opens with the list you were looking at already chosen.</li>
        <li><strong>Search as you type.</strong> Results come from Wikipedia and Wikidata, and from Steam, with the box art, release date and platforms, closest names first. A game shows up as soon as either has a page: an announced game with no Steam page yet comes from Wikipedia, and a game on Steam with no Wikipedia article yet is marked <em>from Steam</em> (Steam results take a few seconds longer). No account or key needed.</li>
        <li><strong>Steam app id</strong> is filled in automatically when Wikidata or the Steam search knows it; it is what brings official Steam news, DLC and updates.</li>
        <li><strong>Add by hand</strong> for a game neither Wikipedia nor Steam knows.</li>
      </ul>

      <h2>Calendar</h2>
      <ul>
        <li><strong>Month grid.</strong> ‹ › change month, <em>Today</em> comes back. Each day shows a cover with a coloured edge: <span style={{ color: '#fff' }}>white</span> release, <span style={{ color: 'var(--accent)' }}>cyan</span> DLC, <span style={{ color: 'var(--maybe)' }}>yellow</span> update; +n means more that day.</li>
        <li><strong>Tap a day</strong> to list only that day; tap it again for the whole month.</li>
        <li><strong>Releases</strong> are your wishlisted games' dates. They refresh once a day; a game announced only for a year stays under <em>Not dated yet</em> until it has a day.</li>
        <li><strong>DLC and updates</strong> come from Steam for the games you own (every list but the Wishlist). Small patches are left out. Tap one to open it on Steam. Games not on Steam get none.</li>
        <li><strong>Past months</strong> go back about four months.</li>
      </ul>

      <h2>News</h2>
      <ul>
        <li><strong>Follow</strong> a game from its sheet, with <em>Everything</em> or <em>Major news only</em> (leaves out patch notes, guides, deals and merchandise).</li>
        <li><strong>From the developers</strong> (top): official Steam announcements.</li>
        <li><strong>Press</strong> (below): headlines from Bing News of the last 45 days. A headline that only mentions the game in passing ("delayed to avoid…", "better than…", "a …-like") is left out.</li>
        <li><strong>Refresh.</strong> News updates when the app opens, at most every six hours per game. The first load of a newly followed game takes a few seconds, since requests are spaced out.</li>
      </ul>

      <h2>Setup</h2>
      <ul>
        <li><strong>A to-do list</strong> for your gaming setup, each item tagged Do, Buy or Someday. Tick items off as you go.</li>
      </ul>

      <HelpCommon />
    </main>
  );
}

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

/** Sports: teams, TV channels, news. */
export function SportsHelp() {
  return (
    <main className="page help" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Sports guide</h1></div>
      <p className="muted" style={{ marginTop: 0 }}>The Sharks, Bears and Raptors: scores, schedules, where to watch in Canada, and the news. Scores, schedules and news come from ESPN.</p>

      <h2>Teams</h2>
      <ul>
        <li><strong>A card per team</strong> with its record and standing, the last result and the next game.</li>
        <li><strong>Live score.</strong> While a game is on, the card shows the score and the period; it refreshes every minute while the app is open.</li>
        <li><strong>Tap a team</strong> for its page: <em>Schedule</em> (the rest of the season by month), <em>Results</em> (latest first) and <em>News</em>.</li>
      </ul>

      <h2>Where to watch</h2>
      <ul>
        <li><strong>Your TV channels</strong> (bottom of Teams): the Canadian channels you get, preset to your package: Sportsnet (East, Ontario, West, Pacific, One), TSN (1 to 5), RDS and RDS 2, TVA Sports and TVA Sports 2, and Prime Video. Tap to add or remove one.</li>
        <li><strong>📺 badge.</strong> An upcoming game on one of your channels shows 📺 and the channel under it. A game on none of them shows nothing.</li>
        <li><strong>Sharks</strong>: the NHL's own Canadian listings, national and regional (RDS for games against the Canadiens, for example; a regional channel such as Sportsnet West only counts if you tick it).</li>
        <li><strong>Raptors</strong>: nba.com's listings, which say TSN or Sportsnet but not which Sportsnet channel.</li>
        <li><strong>Bears</strong>: no source lists Canadian channels for NFL games. Prime-time games (kickoff 7 PM Eastern or later: Thursday, Sunday and Monday nights) show <em>RDS / RDS 2 (prime time, usually)</em>, since that is where they usually are; other Bears games show nothing.</li>
        <li><strong>Refresh.</strong> Listings are read at most every 12 hours; a channel added late may take that long to appear.</li>
      </ul>

      <h2>News</h2>
      <ul>
        <li><strong>Team news</strong> on each team page, and <strong>League news</strong> (NHL, NFL, NBA) on the News tab: breaking and major stories only, such as trades, injuries and signings.</li>
        <li><strong>Tap a story</strong> to read it on ESPN.</li>
      </ul>

      <h2>Fantasy</h2>
      <ul>
        <li><strong>Not built yet.</strong> A placeholder for the 2027 draft prep, to plan before next season.</li>
      </ul>

      <HelpCommon />
    </main>
  );
}

/** Calendar: say it, see it. */
export function CalendarHelp() {
  return (
    <main className="page help" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Calendar guide</h1></div>
      <p className="muted" style={{ marginTop: 0 }}>Say what is coming up once, then look at it whenever you want.</p>

      <h2>Adding</h2>
      <ul>
        <li><strong>Tap the big microphone</strong> at the bottom and say it the way you would tell someone: “I have a haircut next Thursday at 10 am”, “dinner with Marie Saturday at 7:30”, “work meeting tomorrow from 2 to 4”, “ski trip from January 9 to 11”. It is saved as soon as you stop talking.</li>
        <li><strong>On the iPhone home-screen app</strong> the app can't use the microphone itself, so the big button opens the keyboard on a text box: tap the 🎤 key on the keyboard, speak, then <em>Add</em> or the keyboard's Done. Elsewhere, if the app's microphone turns out not to work, it switches to the same box by itself; the ↻ button beside the microphone tries it again.</li>
        <li><strong>Rather type?</strong> The keyboard button beside the microphone opens the same box.</li>
        <li><strong>Several at once:</strong> “dentist Thursday at 3 and dinner Saturday at 7” adds two events.</li>
        <li><strong>What it understands:</strong> today, tonight, tomorrow, weekdays (“Thursday” is the next one coming; “next Thursday” too), dates (“December 12”, “the 15th”), times with or without am/pm (1 to 7 without am/pm mean afternoon or evening), “noon”, ranges (“from 2 to 4”, “January 9 to 11”). Without a time, the event is all day.</li>
        <li><strong>The title</strong> is what is left once the date words and filler (“I have a”, “add”, “to my calendar”) are taken out.</li>
        <li><strong>Check it:</strong> what was added shows in green in the microphone panel, with the day it understood, and appears on its day. <em>Undo</em> takes it back, <em>OK</em> puts it away; tap it to fix anything.</li>
        <li><strong>For one day:</strong> tap the day, then its own microphone: anything you say without a day (“dentist at 3”) goes on that day.</li>
        <li><strong>No reminders.</strong> An app installed from the web can't ping you at a set time without a server, so the calendar is for looking at.</li>
      </ul>

      <h2>Looking</h2>
      <ul>
        <li><strong>One month at a time:</strong> the month fills the screen above the microphone panel, each day showing its events (+n for more; lighter ones are all day; an event over several days shows on each). Swipe up (or scroll down) for the next month, swipe down (or scroll up) for the one before; <em>Today</em> brings you back to this month.</li>
        <li><strong>Tap a day</strong> to see its events with their times.</li>
        <li><strong>Tap an event</strong> to change its title, day, time, end, add a note, or delete it. It also shows the sentence you said.</li>
        <li><strong>Home screen:</strong> the Calendar tile shows your next event, and <em>Coming up</em> starts with your events of the next 7 days.</li>
      </ul>
      <HelpCommon />
    </main>
  );
}

/** The guide behind ? on the home screen: the five sections and the shared parts. */
export function HubHelp() {
  return (
    <main className="page help" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>How it works</h1></div>
      <p className="muted" style={{ marginTop: 0 }}>Five sections, one app. Each section has its own guide behind the ? in its top bar.</p>
      <h2>Sections</h2>
      <ul>
        <li><strong><Link to="/magic/help">Magic</Link></strong>: swipe through every card your commander could play and narrow them down to a deck.</li>
        <li><strong><Link to="/games/help">Games</Link></strong>: library, wishlist, release calendar, news, setup list.</li>
        <li><strong><Link to="/health/help">Health</Link></strong>: workouts with automatic progression, runs, meal ideas, daily routine.</li>
        <li><strong><Link to="/sports/help">Sports</Link></strong>: Sharks, Bears and Raptors scores, schedules, where to watch, news.</li>
        <li><strong><Link to="/calendar/help">Calendar</Link></strong>: say what is coming up and when, and it is saved.</li>
      </ul>
      <h2>Home screen</h2>
      <ul>
        <li><strong>Each tile</strong> shows a status and a detail: your first Magic project with its round progress and today's goal; the covers of what you are playing; your training phase and today's (or the next) workout; the latest Sharks, Bears or Raptors result; your next calendar event.</li>
        <li><strong>Coming up</strong> (below the tiles) covers this week, Monday to Sunday: in date and time order, your own calendar events, each team's next game (with 📺 and the channel when it is on one you get), the next Magic set, and the next thing arriving in Games (a wishlist release, or a DLC or update of a game you own), each only if it happens before the end of Sunday. Tap a line to open it.</li>
        <li><strong>Backup line</strong> above the tiles says when the last backup was made, in red if one failed.</li>
      </ul>
      <HelpCommon />
    </main>
  );
}
