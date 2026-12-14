# Five apps — starting with Sort the Multiverse

Five phone-first home-screen apps from one repository, each with its own address, icon and data:

| App | Address | What it does |
| --- | --- | --- |
| **Sort the Multiverse** | https://godlikegab.github.io/sort-the-multiverse/ | the Commander deck-building swiper (below) |
| **Games** | https://godlikegab.github.io/sort-the-multiverse/games/ | library, wishlist with hype, release calendar, news for followed games, setup list |
| **Sports** | https://godlikegab.github.io/sort-the-multiverse/sports/ | Sharks, Bears and Raptors schedules, scores, where to watch and news |
| **Health** | https://godlikegab.github.io/sort-the-multiverse/health/ | workouts with automatic progression, runs, meal ideas, daily routine |
| **Organization** | https://godlikegab.github.io/sort-the-multiverse/organization/ | say what is coming up and when, and it is saved (a task list comes later) |

There is no server: everything is saved on the phone, fresh data is fetched when an app opens,
and each app backs itself up (its Data page: snapshots on the phone, optionally a secret GitHub
gist, and backup files). Each app has one bar at the top: its logo (back to its first page), its
tabs and **?** for its guide; *Data and backups* is at the top of every guide's last part.
Logos (also the home-screen icons): Sort the Multiverse two cards; Games a sword behind a
controller; Sports a hockey puck (Sharks) behind a football (Bears); Health a running shoe
behind a dumbbell; Organization a speech bubble behind a calendar page.

**Moving from the all-in-one app (December 2026).** Until every app has its data, the main
address still opens the old all-in-one hub, with everything in it. On an iPhone each home-screen
app keeps its own storage, so a new app starts empty and shows *Bring your data over* on its
first page:

1. In the old app: home screen → **Data** → *Move to the separate apps* → **Copy** next to the app.
2. Open the app's address in Safari → Share → **Add to Home Screen**, then open it from the home screen.
3. Tap **Paste** (allow the paste). The data appears; the panel goes away.

*Backup file* (the app's *File* in step 1, or any full backup) and *From GitHub backup* (the old
app's gist, with a token) work too, and each app only takes its own part. In a desktop browser
the apps share storage and bring their data over by themselves. Nothing is removed from the old
app. Once every app has its data, the main address becomes Sort the Multiverse only.

## Sort the Multiverse (the Magic section)

A Magic: The Gathering deck-building swiper for your phone. Build a Scryfall search, then
swipe through the results round by round until only your deck is left. The aim is the best
possible deck for a commander, reached by looking at every card it could play.

It is an installable web app: once it is on your home screen it opens full-screen like any
other app, and everything you do is saved on the phone. There is no server and no account.
The only things that need internet are searching Scryfall and loading card images.

## Put it on your phone

The app has to be published once to a web address (any free static host works). After that
the PC is never needed again.

### Published with GitHub Pages

The app lives at **https://godlikegab.github.io/sort-the-multiverse/**.

To publish a new version after changing the code, run this in the project folder on the PC:

```powershell
npm run deploy
```

It builds the app and pushes the result to the repository's `gh-pages` branch, which GitHub
Pages serves. The site updates within a minute or two; on the phone, close the app fully and
open it again. Your saved projects on the phone are not touched.

### Install on the phone

Open the address in the phone's browser, then:

- **Android (Chrome):** menu **⋮ → Add to Home screen → Install**.
- **iPhone (Safari):** **Share → Add to Home Screen**.

Open it from the home-screen icon from then on. Installing also tells the phone to keep the
app's data.

## Using it

### New project

- **Name, format** and an optional **commander**, which limits the pool to its color identity.
  Every deck is 100 cards: the commander plus up to 99 others.
- **Search builder**: text (name, oracle, flavor, keywords), type line (types, supertypes,
  subtypes), colors and color identity (exactly / including / at most), mana (value, cost
  symbols, produces), power / toughness / loyalty, printing (rarity, set, year, artist),
  format legality (legal / banned / restricted), price (USD, EUR), and flags (`is:commander`,
  paper / Arena / MTGO). Everything combines.
- **Raw Scryfall query**: any [Scryfall syntax](https://scryfall.com/docs/syntax), added to
  the builder's criteria.
- The bar at the bottom shows the **live result count** and the exact query.
- **Swipe order**: card type then A–Z, name, mana value, color, or random.

Creating the project downloads every page of results. Keep the app open until it finishes;
big pools (every card in a commander's colors) take a minute or two.

### Two ways to swipe

- **Continue in order**: every card of the round, grouped by card type and A–Z (or the order
  you chose).
- **Daily shuffle**: a batch of 100 random cards you have not decided yet. The header shows the
  batch progress (37/100) and the project overall. Closing the app resumes the same batch;
  when it is done you can deal another, or stop.
- **Daily goal**: 100 new decisions a day on the first project in the priority order (the others have none) (one shuffle batch, though cards decided
  in order count too). The 100th card brings up a big green check, and the project card and
  page show the last 7 days as dots, ticked on the days the goal was met. A missed day is just
  an empty dot: no streak counter, no reminders.

A card decided in either mode is done in both, so nothing is ever shown twice.

### Swiping

| Action | Swipe | Key (on a computer) |
| ------ | ----- | --- |
| Keep   | right | `Enter` or `→` |
| Cut    | left  | `Space` or `←` |
| Maybe  | up    | `↓` or `↑` |
| Undo (unlimited) | the wide Undo bar | `Z` |
| Flip a double-faced card | tap the card | `F` |
| Oracle text | long-press, or the *i* button | `I` |

Every swipe is saved immediately. Close the app at any point and pick up where you left off.

**Type filter.** The row of chips above the card (All, Creatures, Artifacts, …) shows
reviewed/total for each card type. Tap one to swipe only that type; tap it again for all.

**Nothing to sway you.** The app never shows a card's price or how popular it is, and it
cannot order cards by either, so every card is judged on what it does. The header
estimates the time left at your current pace.

### Rounds

- Round 1's pool is the full search result.
- When every card is reviewed, you **resolve each Maybe** as Keep or Cut.
- The **summary** shows pool size → kept count and how many cards are still to cut.
- **Review lists.** Each round has Keep, Maybe and Cut lists, grouped by card type and
  sorted A–Z, with a search box to find a card by name. In the current round, tap any card to
  move it to another list.
- **Start next round** makes the kept cards the new pool.
- The project page keeps the **history of all rounds**; open any round to see its lists.

### Basic lands

Basic lands are not tracked in the app; add them in ManaBox after exporting.

**Kept cards** on the project page shows how many cards you kept, lands kept, and counts by
card type.

### Picking printings (the final round)

Once a round is finished, **Pick printings** shows every paper printing of each card (arts,
variants and treatments such as borderless, showcase or foil-only). Tap the one you want and
the next card follows. Where a printing comes in both regular and foil, tick *I'll buy this
one foil*. Once every card has a printing, the **Deck** tab shows the deck's total price in
USD for exactly those printings, with each card's price. Prices are never shown while swiping.

**Export to ManaBox** downloads the kept cards as a `.txt` file (there is also a copy
button), one card per line under section headers:

```
// COMMANDER
1 Lathril, Blade of the Elves

// CREATURES
1 Elvish Mystic
1 Llanowar Elves (FDC) 213

// LANDS
1 Bojuka Bog
```

Cards with a chosen printing carry its set code and collector number, the format ManaBox's
text import documents. Foil is not marked in the file; ManaBox does not document a marker for it.

### Managing a project

- **Priority order**: *Reorder* on the projects list puts projects in the order you want to
  work on them (new projects go to the end). Working on a project never moves it, and the first
  one is shown on the home screen.
- **Project art**: *Change art* on the project page picks any printing of the commander, or of
  any other card by name, as the project's picture.
- **Rename** it with the ✎ next to its name.
- **Re-sort** the cards still to review at any time (for example card type in round 1, mana
  value in round 2). Cards already decided are untouched.
- **New project from this search** opens the builder pre-filled with the project's settings.
- **?** at the right of the section bar opens this guide inside the app (each section has its own).

### New cards join automatically

Each time you open the app (at most twice a day per project) it asks Scryfall for cards that
match the project's search but are not in its pool yet, and adds them to the current round as
cards to review. That covers newly released sets and **previews of sets that are not out
yet**: Scryfall lists preview cards as soon as they are officially revealed, and although it
marks them "not legal" until release day, the check accepts them.

- A new card takes its place in the project's order. If you had finished the planeswalkers
  at 38/38, the chip reads 38/39 and that card comes up next, marked **New**.
- The home screen and the project page show how many new cards are waiting.
- **Project page → New cards → Check now** runs the check on demand and lists what was added.
- Nothing can run while the app is closed, so cards appear the next time you open it.

### News

The **News** tab (next to Projects and Shuffle) has three parts:

- **Commander bans and unbans.** The app reads the Commander ban list from Scryfall twice a
  day and notes every change it sees (cards banned in red, unbanned in green, with the date it
  noticed). Changes are noted from the first check on this phone onward; the full current list
  is behind *Current ban list*.
- **In the news.** Headlines about Commander ban announcements from the last four months
  (Bing News); price stories are left out.
- **Upcoming sets.** Every paper set announced on Scryfall, soonest first, with its type, the
  Commander decks released alongside, the release date, how many cards are revealed so far and
  a countdown; sets released in the last 45 days follow under *Just released*. Tap a set to see
  its cards on Scryfall. The next expansion also appears under *Coming up* on the hub's home
  screen.

## Your data and backups

Your progress is protected in three layers, all automatic:

1. **Saved on the phone instantly.** Every swipe is written the moment you make it.
2. **Snapshots on the phone.** About 20 seconds after you stop swiping (and when you leave
   the app) a snapshot is taken: the latest state, plus one per day for the last five days
   you used the app. Before a project is deleted or a restore replaces your data, the previous
   state is set aside too. *Data → Snapshots on this phone* restores any of them.
3. **A copy outside the phone.** Once you connect GitHub, the same snapshot is uploaded to a
   secret gist in your own account. If the phone is lost, reset, or its browser data is
   cleared, install the app again, connect with a token, and tap *Restore*. The card texts and
   images are re-downloaded from Scryfall.

### Turning on the off-phone backup (once)

1. In the app, open **Data** and tap **Create an access token on GitHub**.
2. On GitHub, leave only **gist** ticked, set *Expiration* to **No expiration**, and generate
   the token.
3. Paste it into the app and tap **Connect**. The app uploads a backup and reads it back to
   confirm it works.

The token stays on the phone and can only read and write your gists. The home screen shows
"Backed up to GitHub …" when all is well, and a red notice if an upload ever fails.

Notes:

- A backup holds your decisions and card names, not prices or images.
- An empty app never overwrites an existing backup, and a backup made by another device is
  never overwritten without asking.
- GitHub keeps the history of every upload on the gist's page, as a last resort.
- **Backup file** on the Data page still saves a complete copy to a file by hand.
- Different devices each have their own projects; restoring a backup is how you move them.

## Good to know

- **Basic lands are left out of searches** (`-t:basic` is added); you add them yourself in ManaBox.
- **A project's search is fixed** once created. To change it, create a new project. New cards
  that match the search are still added automatically.
- **Card count check**: after a download the app compares what it saved with what Scryfall
  reported and warns on the project page if they differ.
- **CAD prices**: Scryfall does not provide them, so the price filter offers USD and EUR.
- **Scryfall etiquette**: requests carry an `Accept` header and are spaced at least 100 ms
  apart, per the [API guidelines](https://scryfall.com/docs/api). Browsers set the
  `User-Agent` themselves; a web page is not allowed to change it.

## Games

- **Lists**: Playing, Backlog (never played, unfinished, replay), Wishlist (with a hype level
  from 1 to 5) and Completed (with favourites). Each game records the platforms you own it on
  (Steam, PS5, Switch 2). Tap a game to move it between lists or change anything.
- **Adding games**: type a game's name and results appear as you type, with the cover, release
  date and platforms, from Wikipedia and Wikidata and from Steam's store search, closest names
  first. A game appears as soon as either has a page (The Witcher IV from Wikipedia before its
  Steam page exists, Maneater 2 from Steam before it has a Wikipedia article; Steam-only results
  are marked *from Steam*). No account or key is needed. *Add game* opens
  with the tab you were on already chosen (Playing, Backlog, Wishlist or Completed). Games
  neither knows can be added by hand.
- **Calendar**: a month grid (swipe months with ‹ ›, *Today* jumps back) showing each entry's
  cover on its day, coloured by kind; tap a day to list just that day, tap again for the whole
  month. Entries: release dates of wishlisted games, plus DLC and updates
  for games you own (Playing, Backlog, Completed) that are on Steam, from the game's Steam event
  list: major and regular updates, DLC releases, and announcements that name a day ("free for
  all players December 11", tagged *Update*). Small patches are left out. Past months show
  about four months back; tap a DLC or update entry to open it on Steam. Undated wishlist games are listed as not
  dated yet.
  Release dates of wishlisted games found by search refresh once a day when the app opens; a
  game announced only for a year stays undated until it has an exact day.
- **News**: turn on *Follow* for any game, and choose *Everything* or *Major news only*. The
  feed shows official Steam announcements (for games with a Steam app id, filled in
  automatically from Wikidata), pinned at the top under *From the developers*, and press coverage
  from Bing News below, from the last 45 days. Press headlines must be about the game: one that
  only mentions it in passing ("delayed to avoid Silksong", "rated higher than Silksong",
  "a Silksong-like") is left out. It
  refreshes when the app opens, at most every six hours per game.
- **Setup**: a to-do list for your gaming setup, tagged Do, Buy or Someday.
- **Stats**: completions per year, shown on the Completed tab once dates exist.

News trade-offs: Steam and Bing do not let web pages read them directly, and this app has no
server, so news goes through [Jina Reader](https://jina.ai/reader), a free public service that
fetches a page and passes it on. It sees the game titles and Steam ids being looked up, and its
free tier allows about 20 requests a minute, so the app spaces requests out (each followed
game takes about 7 seconds the first time). "Major news only" drops Steam patch notes and
headlines about patches, hotfixes, guides, deals and merchandise.

Not built yet, as planned: linking Steam and PlayStation accounts (the data has room for it).

## Health

- **Training phase** card at the top of Train: pick Hypertrophy, Strength, Endurance, Power or
  Deload and its start date; it shows the week you are in (also on the home tile).
- **My workouts**: a list to pick from, not tied to weekdays. *Full body* (bench press 5 × 5 at
  225, preacher curls, cable overhead triceps extensions, lat pulldowns, machine lateral raises,
  dumbbell Bulgarian split squats) and *Mid-week* (Romanian deadlifts 5 × 5 at 315, chest-supported
  row, machine chest flies, cable reverse flies, calf raises, cable crunches) come first; the
  usual week (Mon full body, Tue interval run, Wed mid-week, Thu 30-min run, Fri full body) is
  shown under the list as a reminder only. Tap a workout to edit it, or *New workout* to make
  your own: a name and exercises with target sets × reps (a range such as 8–10 for hypertrophy)
  and an optional starting weight (blank = suggested from your last session), in any
  order. *Add exercise* searches your exercises and the open
  [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (about 870 exercises with
  pictures and steps), or makes your own; *read a machine label* fills the name and base weight
  from a photo, in the browser ([Tesseract.js](https://tesseract.projectnaptha.com/); the first
  time it downloads its reader, about 15 MB).
- **Logging**: *Start* fills in the target sets at the suggested weight (change it any time);
  log weight × reps per set. Each exercise shows its note (machine settings): tap it to edit it
  right there. The workout is saved as you go, so it survives closing the app. The plate button beside
  each set's weight opens a bar to load instead of typing: tap the plates for each side (45, 35,
  25, 10, 5, 2.5 lb, colour-coded), pick the bar (45, 35, 25, 15 or none for plate-loaded
  machines; remembered per exercise), and *Use* puts bar + both sides in the set.
- **Exercise sheet** (tap an exercise anywhere): an alternating two-picture demonstration and
  how-to steps (any exercise can take a picture from the library), your notes, and its stats:
  progression % of the estimated one-rep max from the first to the latest session, the change
  in top-set weight, best set, a chart and the last five sessions. Machine tags (e.g. "Smith
  machine", tracked apart), progression type and weight step are set here too.
- **Progression**, from the last session on the same machine, never to failure.
  *Strength* (5 × 5): when every set reaches 5 and a 6th rep comes on the last set (5-5-5-5-6),
  stop there; next time is +5 lb (the weight step). *Hypertrophy* (3 × 8–10): when all three
  sets reach 10, next time goes up the exercise's weight step (the smallest jump on that
  machine, set on its sheet); stuck at 8-8-8, a small drop is offered as a button, never
  applied by itself. An exercise without a starting weight starts from the first weight you
  log. Pyramid and max-reps lifts (older data) are logged and charted only.
- **History**: every finished workout with its date, sets, pounds lifted and duration; tap one
  to see or edit it.
- **Start over** (bottom of Train) deletes every workout and exercise to build your own from
  scratch; exercises with logged sessions stay so history is kept, and a copy goes to Data's
  snapshots first. An exercise with no sessions can be deleted from its sheet.
- **Progress** tab: *Running* (the same run progress as the Run tab: best distance in the goal
  time, its change, weekly and total kilometres, chart) and *Lifting*, a line chart per charted
  exercise of the best estimated one-rep max per session (Epley: weight × (1 + reps ÷ 30));
  max-reps lifts chart the reps.
- **Run**: a **run goal** card (20, 30, 45 or 60 minutes; 30 by default) with your best distance
  in that time. One Start/Stop button with time, distance (km) and pace per km; while running, a
  bar fills toward the goal time with "on pace for … km" against your best, and the phone beeps
  at the goal time (keep going or stop). **Progress**: best distance in the goal time, its change
  from the first to the latest run, kilometres this week and last week, totals, and a chart of
  distance in the goal time, distance, pace or 5K-equivalent time (Riegel's formula).
  **History**: tap a run for time, pace, distance in the goal time, 5K equivalent, kilometre splits
  and notes, or to delete it; *Add a run* types one in by hand (treadmill). GPS runs keep their
  distance at every full minute, so the goal-time distance and splits are exact; older and
  hand-added runs close to the goal time are scaled to it (shown with ≈).
  Limitation: phones pause web apps, and their GPS, when the screen locks or another app is
  in front. The app keeps the screen awake while running, the time always comes from the
  clock, a pause is bridged in a straight line (shorter than a winding route), and the run is
  saved every few seconds so reopening the app resumes it. iPhones do not vibrate for web
  apps, so the goal-time signal is a beep (and the bar turns green).
- **Meals**: one meal idea per cuisine each week for a portioned diet plan (52 cuisines, so 52
  ideas to choose from without refreshing), each combined fresh from an ingredient list within its cuisine: a protein and a carb to weigh to the plan's amounts
  (the carb comes with the dish format: tacos, risotto, pide, poke bowl…), a sauce or seasoning,
  a fat source and three or four vegetables, such as "Chermoula lamb with pearl couscous" with
  almonds and carrots, zucchini, fennel. About 31,800 dishes and over 270 million combinations,
  all made from what a regular Quebec grocery store carries (hard-to-find ingredients such as achiote,
  tom yum paste, curry leaves, berbere, injera, yuca or sumac are swapped for easy ones);
  no amounts or nutrition numbers. *Get this week's ideas* deals one idea from every cuisine
  (Mexican to Sri Lankan, German, British and Irish, Eastern European, Nordic, Taiwanese,
  Argentinian, Colombian and Venezuelan, West African among them), never a dish shown in the last
  year; ideas are shown compact (*More* opens the details). On
  each idea: *Swap* (another dish of the same cuisine), ♡ to keep it under Favourites, *Not for us* to never see
  that dish again (undo at the bottom), and *Recipe*, which opens the recipe in the app: 6 portions
  by default (each meal eaten three times by two people; *Portions* switches between 2, 4, 6 and 8
  and scales the sauce amounts), with an ingredient list (protein, carbs, fat, vegetables, sauce) and numbered steps for the marinade
  or seasoning, the carb, the sauce, the vegetables, the protein (method, time and safe
  temperature), putting it together and the fat, storage when there are leftovers, and an estimated total time.
  **Pick 3 for the week**: a *Pick* button on each idea and favourite; picks are listed at the top
  and stay through any number of *New ideas* (a whole new set; every idea dealt this week stays
  under *Earlier ideas this week*). *+ Our own meal* counts a meal of your own among the three, or finds one of the
  app's dishes by name (with its recipe). With three they lock in, and the tab shows just those three, each with its own
  *Portions* (2, 4, 6 or 8, default 6; also changeable on its recipe page, which opens at that
  meal's portions), and a **grocery list** for them at those portions: protein and carbs from a per-portion weight (150 g raw protein and
  75 g dry carbs unless changed under *Weighed amounts*; potatoes, bread and tortillas scale from
  it), typical amounts per portion for the vegetables, and every sauce ingredient added up across
  the three recipes, rounded up to what you buy (limes, bunches of herbs, cloves of garlic, cans
  of coconut milk), grouped Meat and fish / Produce / Carbs / Dairy and eggs / Pantry / Spices.
  Tap an item to tick it off in the store (your own meals aren't in it). *Change picks* unlocks the
  week. Meal weeks start on
  Saturday, the planning and shopping day.
- **Routine**: one step at a time through the day; tap Done for the next. *Edit routine*
  changes the steps. An optional food log keeps what you ate, by day, without targets.

## Sports

- **Teams**: San Jose Sharks, Chicago Bears, Toronto Raptors, each with the record, a live
  score while a game is on (refreshed every minute while the app is open), the last result
  and the next game.
- **Team page**: the season schedule by month, results, and team news (videos left out).
- **Where to watch (Canada)**: *Your TV channels* at the bottom of Teams lists Canadian channels,
  preset to your package in Sherbrooke (Sportsnet East, Ontario, West, Pacific and One, TSN 1 to 5,
  RDS and RDS 2, TVA Sports 1 and 2, Prime Video); tap to change. An upcoming game on one of them shows 📺 and the channel under
  it; other games show no channel at all. Listings: the NHL's own schedule for the Sharks
  (national and regional Canadian channels), nba.com for the Raptors (TSN or Sportsnet, without
  saying which Sportsnet channel). No source lists Canadian NFL broadcasts, so Bears prime-time games
  (kickoff 7 PM Eastern or later) show "RDS / RDS 2 (prime time, usually)", where they usually
  air, and other Bears games show none. Both sources refuse direct browser access and go through the same relay as game news,
  read at most every 12 hours.
- **League news**: NHL, NFL and NBA, breaking and major news only (ESPN's headline news plus
  stories about trades, injuries, signings and the like). Stories show ESPN's picture beside the
  headline.
- **Fantasy**: a placeholder for the 2027 Sleeper draft prep, to plan before next season.

Data comes from ESPN's public JSON endpoints, which allow browser access, so nothing extra
is needed. They are unofficial and undocumented, so a change on ESPN's side could break a
view until it is updated. (The NHL's own API does not allow browser access, and ESPN's
team-details address doesn't either, so team details are read from the schedule.)

## Calendar

- **One month at a time**: the month fills the screen, each day showing its events, with the
  microphone in its own panel below. Swipe up or scroll down for the next month, swipe down or
  scroll up for the one before (one gesture, one month); *Today* comes back to this month.
- **Say it once**: tap the microphone and say what is coming up the way you would tell someone
  ("I have a haircut next Thursday at 10 am", "dinner with Marie Saturday at 7:30", "work meeting
  tomorrow from 2 to 4", "ski trip from January 9 to 11"). It is saved as soon as you stop talking
  and shown in green in the microphone panel with the day it understood; *Undo* takes it back, a tap
  opens it to fix. Several events can be said at once ("dentist Thursday at 3 and dinner Saturday
  at 7"). The keyboard button beside the big microphone opens a text box (type, or use the
  keyboard's own microphone key, then *Add*). In the app installed on an iPhone, the big button always
  opens the keyboard on that box, ready for its 🎤 key (the app's own microphone never hears anything
  there). Elsewhere, if the app's microphone turns out not to work, it says so once and switches to
  the box; the ↻ button beside the microphone switches back.
  No hint texts: the box and the panel stay bare.
- **What it understands**: today, tonight, tomorrow, weekdays (the next one coming), dates
  ("December 12", "the 15th"), times with or without am/pm (1 to 7 without am/pm mean afternoon or
  evening), noon, ranges of hours or days. No time means all day. The title is the rest of the
  sentence without the date words and filler ("I have a", "add", "to my calendar"). Everything is
  read on the phone; nothing is sent anywhere.
- **Tap a day** to see its events with times; its own microphone adds to that day when the
  sentence names none ("dentist at 3").
- **Tap an event** to change the title, day, time, end time or last day, add a note, or delete it.
- **No reminders**: an app installed from the web cannot show a notification at a set time without
  a server, so the calendar is for looking at.

## Development (Windows)

Needs [Node.js](https://nodejs.org) 20 or newer.

```powershell
npm install
npm run dev
```

Opens the old all-in-one app on `http://localhost:5173` with hot reload; `npm run dev:health`
(or `dev:magic`, `dev:games`, `dev:sports`, `dev:organization`) runs one app. `npm run build`
typechecks and writes the publishable site to `dist` (the root app, then each app in its folder);
`npm run preview` serves it on port 4173; `npm run deploy` publishes it. `node scripts/icons.mjs`
redraws the home-screen icons from the logos.

```
apps/magic/         Sort the Multiverse: store.ts (projects, rounds, undo), scryfall.ts, query.ts, pages/, components/
apps/games/         Games
apps/sports/        Sports
apps/health/        Health (Train.tsx, plan.ts = progression, Run.tsx, Meals.tsx, …)
apps/organization/  Organization (calendar/)
  each app:         routes.tsx (tabs, pages), main.tsx, index.html, Help.tsx (guide), CLAUDE.md (notes)
shared/             what every app uses: storage engine (store.ts, db.ts), backups (autosave.ts),
                    moving data in (transfer.ts, Move.tsx), app frame, Data page, logos, styles, sw.js
legacy/             the old all-in-one hub, kept at the main address until the move is done
icons/<app>/        home-screen icons and favicon of each app
```
