# The shared layer

The same code in the four app repositories (Health, Games, Sports, Sort the Multiverse). They started as four identical copies. **Since December 28, 2026 each app has its own chat, and a chat changes only the copy in its own repository**, so the copies may drift apart in how things look. What they must keep the same is the data: what `app.ts`, `store.ts`, `db.ts` and `autosave.ts` store and back up. When a change there, or a repair, or something the owner wants "in every app", should reach the other three, say so to the owner in one line, to be asked for in those chats; never push to another app's repository.

Only what an app's essential pages need lives here (the cut back to the foundation, December 25, 2026). What was taken out, and how to bring it back, is in each repository's `docs/add-ons.md`. `magic.ts` and `store.ts` name Magic's record types in every app because the backup format grew from them. Nothing here imports from `apps/`.

## Start-up and frame

- `app.ts`: which app this build is (`APP_ID`), `APPS` with each app's `collections`, `DB_NAME`, `lsKey`, the gist file name. The same union of all apps in every repository. Collections of parts that were set aside stay listed: their data is still kept and backed up.
- `boot.tsx`: starts an app and holds the small services that listen to the whole document: `initFeel` (presses, ripples, haptic tick, sounds), `ScrollKeeper` (a new screen opens at its top, Back returns to where it was left), `initEdgeBack` (swipe from the left edge, installed app only), `initPops` (a number that changes in place rolls: the classes in `POPS`, or `data-roll` on anything else), `initStorage` (says when the phone could not save), `initSnow` (December 1 to January 6), the grain that keeps soft light free of bands (`--grain`). Every button, link and fold answers a finger by itself (`CONTROL`); a part marked `data-quiet` does it itself (a button to hold).
- `AppFrame.tsx`: header (a round button, the app's name, the round ?), routes, the dock (half the tabs on each side of the logo, so an even number of tabs; with `mid`, a page of its own takes the logo's place and the app's name in the header leads home, as in Sort the Multiverse). `useDay` rebuilds the page when the local day changes, so a resumed app never shows yesterday. A tab slides in from its own side of the dock, a page deeper than the tabs from the right (`--from`). A tab's icon comes from its label (`TAB_ICONS` in `icons.tsx`).
- `later.tsx`: `later(() => import('./Page').then((m) => m.Page))` keeps a page out of the first download; `loadRest` fetches them all shortly after start. `initStale` reloads once when an old page asks for a file that is gone.
- `launch.ts` (opening moment), `viewport.ts` (iPhone screen height, `--app-h`, `--gap-fix`).
- `sw.js`: service worker template (`vite.config.ts` fills in the app, the folders to leave alone and the list of files). Saves every script and style of the version, so pages never opened still work offline, and up to 320 pictures from other sites. Bump `CACHE` when changing it.

## Data: nothing the owner did may get lost

- `store.ts`: the engine. One IndexedDB database per app; snapshots, backup files, restores. Changing the shape of stored data needs a version bump with a migration in `openDatabase`; a new optional field needs none.
  - `steady(work)` runs work on the database, and once more on a fresh connection when iOS dropped the old one while the app slept. A full phone or a dead storage becomes a sentence a person understands, shown above the dock. Everything the owner does goes through it; backups and restores through `held`, the same without the line above the dock (the Data page says it in its own place).
  - A restore puts everything in place **in one transaction, or nothing at all** (`replaceWith`); a backup that holds nothing of this app is refused. `onRestore` lets an app do its own part after it (Magic fetches the card texts).
  - `buildSnapshot` is the small copy (GitHub, the phone's own snapshots; no card texts), `exportBackup` the file (with them). Both can be restored in any app that finds its own part in them.
- `db.ts`: the `items` collections (`list`, `get`, `put`, `putMany`, `remove`, `useCollection`, `useDoc`). **`change(col, id, (now) => next)`** changes a record as it stands in storage, in one go: use it wherever quick taps or a finished download could write over each other. A new collection must be added to `APPS[…].collections`, or it is never backed up. Names starting with `cache:` hold what can be fetched again and are never backed up; `tidyCache` drops old answers once a week.
- `hooks.ts`: `useTyped(value, save)` for anything typed: kept a moment after the last key, and at once when the field or the app goes away. When a line is added by a button, give the words back if saving fails (`.catch(() => setText(text))`).
- `autosave.ts`: a snapshot about 20 s after a change and on leaving, then the GitHub gist when connected. Never change these rules: an empty app never uploads; another device's backup is never overwritten without a choice, so GitHub is looked at before an upload when the last look is over 15 minutes old; a phone that suddenly holds less than half of what it last uploaded asks too (`conflict.shrunk`; call `expectLess` before a large delete made on purpose); a safety copy is kept before a delete or a restore; a phone too full for its own snapshot still uploads. `soft` errors (no connection) are tried again by themselves; `needsLook` decides the red dot on the Data button.
- `BackupPage.tsx`: the Data page (three arcs, one per copy of the data). *Get the newest version* asks the server first, then clears this app's own saved files only and has the service worker keep them again (`postMessage('fill')`).
- `day.ts`: `localDay(date)`. "Today" is the date on the wall, never `toISOString()`: west of Greenwich, that is already tomorrow in the evening.
- `find.ts`: `matches(name, typed)` and `matcher` for lists: accents, curly quotes and a missing apostrophe do not matter, a short word has to start a word. Never `toLowerCase().includes`.

## Tests

`npm test` runs everything in `shared/tests` and `apps/*/tests` in a few seconds; `npm test -- backup` the files whose name holds that word. **`npm run deploy` runs them first, and one that fails stops it: nothing is published.** Never loosen a test to get past it.

`run.mjs` loads the app's own code through Vite onto a stand-in for a phone (`phone.ts`): a real IndexedDB in memory, a clock the test moves, a web that answers what the test says. `const p = phone('2027-01-20T09:00')`, `await p.load('/shared/db.ts')`, `p.reopen()` (the app closed and opened again), `await p.pass(ms)`, `p.online = false`, `p.web = (url, init) => …`; `github.ts` is a GitHub for the backup. It covers what must never go wrong (saving, restoring, the backup's rules, each app's own arithmetic), not how a page looks: pages are looked at (see the end). When a fault is found, first write the test that shows it.

## Building blocks

- Sheets and words: `Modal.tsx` (pull down, Escape, back; a press must begin outside to close it; a screen reader names it by its first heading, or by `data-sheet` on something inside; its top line with the close button stays put while the sheet scrolls), `say.tsx` (`say(text, undo?)` for one line above the dock, `ask`, `askText`; never the browser's own boxes), `Fresh.tsx` (what's new, from the app's `fresh.ts`; a new list needs a new `id`).
- `bits.tsx`: `Switch` (the one on/off row), `Digits` (a running clock whose figures do not jump), `CountPill` and `daysTo`, `Wait` (quiet shapes where something from the internet is still on its way, `as` says which; a page that waits only for the phone's own data keeps the small ring), `Trouble` (could not be fetched, with *Try again*), `Empty` (a page or tab with nothing yet: an icon, a line, at most one thing to do), `None` (nothing in this one part of a page), `Gone` (a page whose thing no longer exists).
- `Flick.tsx` (large cards one at a time), `LineChart.tsx` (`LineChart`, `Spark`), `Guide.tsx` and `HelpCommon.tsx` (the guide).
- `Solid.tsx`: a thing with six sides that stands in the page: a game's case, a deck, a card. `Solid` takes its sides and a reflection (`mirror`); its depth is `--z`, its angle `--t`. `Turnable` puts it in the hand: a drag turns it, a flick spins it, a tap turns it over (or does `onTap`), and it always settles on a side. `--n` is the sine of the angle, for light that runs over it (`.foil-run`).
- `Crown.tsx`: what the page is about, in the header once the page's own picture has scrolled away; a tap goes back to the top. Put it inside the hero as its last child, never inside a button. One a page. In a sheet it takes the sheet's top line.
- `drawn.tsx` and `clay/`: things are drawn as layers on a 48 × 48 stage (the drawings lie in each app's `drawn/` folder and are not shipped) and then sculpted by `clay/make.mjs` into small objects with one light from the upper left (320 px WebP; its README says how). `Drawn` shows one, `Shape` puts one in another drawing, `Wares` is a wall of things to buy or do as tiles, ticked where they stand. After changing a drawing, sculpt it again and look at it at 40 to 60 px.
- Icons: always named where they are used, `data-ico="play"` on a button or `<i className="ink" data-ico="search" aria-hidden />` in a line; the names are `PATHS` in `decor.ts`, one that is not there shows nothing. **No typed symbols** (ticks, crosses, arrows): the font has none, so the phone would draw its own. An arrow is `<i className="go" />`, a fold's is `<i className="chev" />`.
- A heading that leads somewhere: `<h2 className="sec-head"><Link to="…">Words</Link></h2>`. A search field: `.find-box`. A row of chips that scrolls sideways puts the chosen one in the middle by itself.
- `fly.ts` (a tapped picture flies into the element marked `data-fly` that shows it), `burst.ts` (sparks, for real accomplishments only), `share.ts` (share sheet, else a download or the clipboard), `sound.ts` (synthesized, off with the Sounds switch), `awake.ts` (`useAwake`), `pull.ts` (`usePull`, pull down to refresh), `glide.ts` (the lens slides between choices; the chosen one has the class `on` or `active`).
- `relay.ts`: the Jina Reader, for sites that do not let a browser read them. It sees the addresses asked for, never anything about the owner. Requests stand in one line, at most about 20 a minute; pass `first` for what someone is waiting for.

## The look

(Sort the Multiverse has its own look since December 28, 2026, a forge: its grays at the top of `ui.css` differ, `sound.ts` takes an app's own voice there (`setVoice`), and where its `look.css` says otherwise, that holds. The other apps take over what fits when their turn comes.)

True black, cyan, neon: **black is the material, light is the accent.** One file holds it, `ui.css`; the app's own `look.css` follows and holds everything that is only its own. The rules:

- **One light a screen, one thing that glows: its hero.** The page stands in its tab's light (`--glow`, set in `look.css` from `html[data-tab='…']`) or in the light of its picture. Cyan (`--accent`, `--lit`) is for the main action, progress and the hero; green means done or kept, gold a record, red a cut or a loss. Nothing else is coloured.
- **A hero stands on a ground of its own** instead of floating: the rink, field or court in Sports, the floor of the gallery in Games, the iron mold in Sort the Multiverse, the instrument in Health. What a person could hold is a solid that turns in the hand; figures and things are sculpted, one light from the upper left, a faint reflection under them. One such thing a screen; in lists they are small and still.
- **The screen answers**: parts rise as they come into view, the hero sinks away as you scroll (`.recede`, inside it; both only where the browser can tie a movement to the scroll), numbers roll.
- **Glass, one level deep.** A card is `.panel` (`--glass`, `--edge`), never a card in a card; what sits in one is parted by hairlines (`--line`). A track or a field is sunken (`--sunk`), what is chosen in it is a neutral lens (`--lens`), and any-of-many chips light up pale.
- **Type makes the order, not boxes.** Each app has its cut of the same letters: `--df --dw --ds --dt` for titles, `--nf --nw --ns --nt` for large numbers, set at the top of `look.css`. Everything else is quiet. Sentence case; no capitals, no spaced-out letters, no icon or line beside a heading.
- **One centre line.** Headings (`.sec-head`, `.page-head`), heroes, tiles and numbers stand on it; only lists of things to read start at the left. Two buttons side by side are equal (`.row.pair`), one alone is full width, a short last row stands in the middle. Side padding is `--gutter`.
- **Simple screens:** one main action (`.btn.primary`), which on a tab stands clear of the dock on what an iPhone shows of a page (390 × 763 of an iPhone of 844, 375 × 734 of a small one): what explains it comes after it, and what leads the page gives way there (`100svh` less the two safe areas, never `svh` alone). Details behind a tap, no titles or explanations on tabs (they live in the guide), no screen left mostly empty. Numbers go in one strip (`.stat-tiles`), choices of one in a `.seg` or `.pick-tiles`, folds are `.fold` (a section) or `.tuck` (a line in a card).
- Controls are at least 38 px high, better 44, and each has a name: one that shows only an icon needs an `aria-label`. Reduced motion is respected everywhere. What moves for ever moves by `transform` or `opacity` only, one animation an element. Curly apostrophes and quotes in everything shown.

**Fonts.** Mona Sans (`fonts/`, GitHub, SIL Open Font License, the licence beside it), one variable file with weight and width; `mona-sans-ext.woff2` holds the letters of other Latin alphabets and loads only where one appears. Sort the Multiverse adds Newsreader. `index.html` preloads the font and the service worker keeps every `woff2` with the scripts and styles.

## Traps

- `.empty` is a large block: never a state class on something small (use `.unset`, `.letter`, `.no-art`).
- Never `tabular-nums`: in this font it brings a typewriter's 1 and a slashed 0. A running clock uses `Digits`.
- `body` has no background (the page's light lies behind it), and a decorative light needs `pointer-events: none`.
- `all: unset` in a rule wipes the `display` an earlier rule gave: put it first. A rule for all children (`.x > *`) loses to a child that begins with it: name the parent twice (`.flick.flick > *`).
- Two children of one parent must never share a React `key`: the old one stays on the page under the new one.
- A transform left on a page part breaks fixed bars and sheets inside it: animate opacity, or use a `backwards` fill only.
- `--gap-fix` only stretches backgrounds; no control may sit below the reported bottom edge (iOS can report a short screen at launch and correct it later without an event).
- An absolutely placed element at `left: 50%` gets half the width unless it has `width: max-content`.
- A page with a `.footer-bar` hides the dock. Its main button must clear that bar at 390 × 763 too.
- A gradient's id is global: one drawn more than once on a page needs its own (`useId`). Name it in the drawing (`fill="url(#…)"`), never in a stylesheet. On a line that is exactly level or upright a gradient needs `gradientUnits="userSpaceOnUse"`, or the line is not drawn.
- A strip that runs to the screen's edges (`margin: 0 calc(-1 * var(--gutter))`) and shows one item in the middle needs `padding: 0 calc(50% + var(--gutter) - <half the item>)`: percent padding is measured on the parent, not on the wider strip.
- A strip that scrolls sideways sets `--rise: none`: in WebKit a scroller that rises with the page and holds a drop shadow loses its first corner.
- `position: sticky` inside a padded scroller sticks at the padding, not at the edge; an SVG laid over something needs a positioned box of its own around it; `z-index: -1` needs `isolation: isolate` on its parent.
- Rings of marks are drawn as SVG paths: the hard stops of a conic gradient are jagged.
- What a page holds is often what it was opened with (`useState(…)` from its address): a page about one thing is keyed by its `id` (`One` in Health's `routes.tsx`), or the next one would show the last one's.
- A picture that arrives fades in with `!important` (`img[data-arrived]`): one with an animation of its own needs `!important` too, on a stronger selector (the exercise pictures in Health).
- An element with `opacity` below 1, a `mask`, a `filter` or `overflow: hidden` flattens the 3D inside it: those sit outside `.solid-body`. A reflection of a solid is a second scene looked at from lower down (`perspective-origin: 50% 150%`).
- A height in percent inside a grid row of its own height (`auto`) is measured on the picture's own size: place such a picture absolutely.
- A picture shown inverted (`filter: invert`) must not carry the shimmer of a waiting one: it turns white (`img[src*='.svg'][data-wait]` in Sort the Multiverse).
- A bundled picture comes in by `import.meta.glob('./clay/*.webp', { eager: true, query: '?url&no-inline', import: 'default' })`; the service worker keeps every `.webp` of the bundle, so it is there offline too.
- An `AbortError` is a download given up as well as a change the phone gave up: `steady` repeats only the second.

**Safari's engine** (WebKit) does these differently from Chromium. Each was a fault on the page, found by comparing the two:

- A grid item with a height in percent and an `aspect-ratio` gets a width of 0. Say its width outright; `.deck-room` in Sort the Multiverse measures the room with container units (the swipe page showed no card at all).
- A box with an `aspect-ratio` grows with a picture of `height: 100%` in it: the picture goes `position: absolute`.
- `-webkit-box-reflect` is drawn without its fade: a reflection is a second copy (`.mirror`).
- Words in a nested `overflow: hidden` are not drawn again when an ancestor goes from `visibility: hidden` to visible. Hide with `opacity`, and `inert` against fingers and screen readers (`Crown.tsx`).
- `mix-blend-mode` is not applied to a picture that moves: use real transparency.
- A grid row aligned by `baseline` keeps the widths of the value it showed first. A name and a value that changes stand in a flex row (`.ls-top` in Sports).

## Checking a change

`npm run build` typechecks, `npm test` runs the tests. Then look at it in Chromium at 320, 360, 390 and 430 px wide, empty and full, offline, and with reduced motion. Safari's engine can be tried in a cloud session too: `apt-get install webkit2gtk-driver gir1.2-webkit2-4.1 python3-gi gir1.2-gtk-3.0`, then a small window with a `WebKit2.WebView` (from the system's own Python, under `xvfb-run`) opens a build served locally, and its pictures beside Chromium's show what differs. Its Linux build now and then leaves a rounded corner undrawn: repeat before believing. Nothing here has been tried on a real iPhone by Claude: the status bar, haptics, the share sheet and sounds are only known to work as far as Chromium shows. Ask the owner for the version line on the Data page when a change does not seem to reach the phone.
