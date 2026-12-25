# The shared layer

The same code in the four app repositories (Health, Games, Sports, Sort the Multiverse). Every file here is identical in all four, this one included. **A change to any of them belongs in all four**: make it once, copy the file to the other three, build all four, publish all four. When the owner asks for something "in every app", that is what it means. `diff -rq` the folders before committing.

`magic.ts` and `store.ts` name Magic's record types in every app because the backup format grew from them. Nothing here imports from `apps/`.

## Start-up and frame

- `app.ts`: which app this build is (`APP_ID`), `APPS` with each app's `collections`, `DB_NAME`, `lsKey`, the gist file name. The same union of all apps in every repository.
- `boot.tsx`: starts an app and holds the small services that listen to the whole document: `initFeel` (presses, ripples, haptic tick, sounds), `ScrollKeeper` (a new screen opens at its top, Back returns to where it was left), `initEdgeBack` (swipe from the left edge, installed app only), `initPops` (a number that changes in place rolls up or down: the classes in `POPS`, or `data-roll` on anything else), `initSnow` (December 1 to January 6), and the grain that keeps soft light free of bands (`--grain`). Every button, link and fold answers a finger by itself (`CONTROL`); a part marked `data-quiet` makes its own sound and shows its own press (the life counter), and a sound a control has just played itself is not followed by the general tap (`justPlayed`).
- `AppFrame.tsx`: header (a round button, the app's name, the round ?), routes, the dock (half the tabs on each side of the logo, so an even number of tabs). Holds `QuickMenu`, `FreshHost` and `SayHost`. `useDay` rebuilds the page when the local day changes, so a resumed app never shows yesterday. A tab slides in from its own side of the dock, a page deeper than the tabs from the right (`--from`). A tab's icon comes from its label (`TAB_ICONS` in `icons.tsx`).
- `later.tsx`: `later(() => import('./Page').then((m) => m.Page))` keeps a page out of the first download; `loadRest` fetches them all shortly after start. `initStale` reloads once when an old page asks for a file that is gone.
- `launch.ts` (opening moment), `viewport.ts` (iPhone screen height, `--app-h`, `--gap-fix`).
- `sw.js`: service worker template (`vite.config.ts` fills in the app, the folders to leave alone and the list of files). Saves every script and style of the version, so pages never opened still work offline, and up to 320 pictures from other sites. Bump `CACHE` when changing it.

## Data

- `store.ts`: the engine. One IndexedDB database per app; snapshots, backup files, restores. Changing the shape of stored data needs a version bump with a migration in `getDb()`; a new optional field needs none.
- `db.ts`: the `items` collections (`list`, `get`, `put`, `putMany`, `remove`, `useCollection`, `useDoc`). A new collection must be added to `APPS[…].collections`, or it is never backed up. Names starting with `cache:` hold what can be fetched again and are never backed up; `tidyCache` drops old answers once a week.
- `autosave.ts`: a snapshot about 20 s after a change and on leaving, then the GitHub gist when connected. Never change these rules: an empty app never uploads; another device's backup is never overwritten without a choice, so GitHub is looked at before an upload when the last look is over 15 minutes old; a phone that suddenly holds less than half of what it last uploaded asks too (`conflict.shrunk`; call `expectLess` before a large delete made on purpose); a safety copy is kept before a delete or a restore. `soft` errors (no connection) are tried again by themselves; `needsLook` decides the red dot on the Data button.
- `BackupPage.tsx`: the Data page (three arcs, one per copy of the data). *Get the newest version* asks the server first, then clears this app's own saved files only and has the service worker keep them again (`postMessage('fill')`).

## Building blocks

- Sheets and words: `Modal.tsx` (pull down, Escape, back; a press must begin outside to close it; a screen reader names it by its first heading, or by `data-sheet` on something inside; its top line with the close button stays put while the sheet scrolls), `say.tsx` (`say(text, undo?)` for one line above the dock, `ask`, `askText`; never the browser's own boxes), `Fresh.tsx` (what's new, from the app's `fresh.ts`; a new list needs a new `id`).
- Pieces: `bits.tsx` (`Switch`, the one on/off row; `Digits`, a running clock whose figures do not jump; `CountPill`, `daysTo`; `Trouble` for anything that could not be fetched, `Gone` for a page whose thing no longer exists), `Flick.tsx` (large cards one at a time), `Story.tsx` (full screens that move on by themselves), `Guide.tsx` and `HelpCommon.tsx` (the guide), `LineChart.tsx` (`LineChart`, `Spark`), `Quick.tsx` (quick menu: hold the logo, or tap it on Home; the app's `quick.ts` gives shortcuts and `find`; results open through links such as `?ex=` or `?game=`, read once and cleared; what it leads to is built afresh, see the traps).
- Pictures: `Tilt.tsx` (a card you can tip), `fly.ts` (a tapped picture flies into the element marked `data-fly` that shows it), `Poster.tsx` (pictures drawn on a canvas to share: `p.text` and `p.big` take a `cut`, `t` for names, `n` for large numbers, `b` for the rest; it loads the letters before drawing), `burst.ts` (sparks, for real accomplishments only).
- **`Crown.tsx`**: what the page is about, in the header once the page's own picture has scrolled away (a small picture, the name, a short note such as what is left); a tap goes back to the top. Put it inside the hero as its last child, never inside a button; it watches the element it stands in. One a page. In a sheet it takes the sheet's top line.
- **`drawn.tsx`**: the kit every small drawing is made with (food, gaming gear): layers of solid shapes on a 48 × 48 stage (`o` an ellipse, `r` a box, `pen` a stroke), one sheen from the upper left, a thin dark gap between parts (`--under` is the colour behind). `Drawn` is one picture, `Wares` a wall of things to buy or do as tiles, ticked where they stand.
- Handing over: `share.ts` (share sheet, else a download or the clipboard), `ics.ts` (events with alerts for the phone's calendar, the only way to remind while the app is closed).
- Senses: `sound.ts` (synthesized, off with the Sounds switch), `awake.ts` (`useAwake`), `pull.ts` (`usePull`, pull down to refresh), `glide.ts` (the lens slides between choices; the chosen one has the class `on` or `active`), `decor.ts` (an icon on the few buttons where a sign says it faster, chosen from the button's words in `BUTTONS`, never on a `.ghost`; icons for empty lines, `EMPTY`; inline icons are `<i className="ink" data-ico="…" aria-hidden />`, names in `PATHS`). **No typed symbols** (ticks, crosses, arrows): the font has none, so the phone would draw its own. An arrow is `<i className="go" />`, a fold's is `<i className="chev" />`.
- `relay.ts`: the Jina Reader, for sites that do not let a browser read them. It sees the addresses asked for, never anything about the owner. Requests stand in one line, at most about 20 a minute; pass `first` for what someone is waiting for.
- `hooks.ts`: `useDebounced`, `copyText`, `scrub` (a finger sliding along equal bars).

## The look

True black, cyan, neon, and since the redesign of December 2026 ("premium feel and look"): **black is the material, light is the accent.** One file holds it, `ui.css`; the app's own `look.css` follows and holds everything that is only its own. The rules:

- **One light a screen, one thing that glows: its hero.** The page stands in its tab's light (`--glow`, set in `look.css` from `html[data-tab='…']`) or in the light of its picture. Cyan (`--accent`, `--lit`) is for the main action, progress and the hero; green means done or kept, gold a record, red a cut or a loss. Nothing else is coloured.
- **Ground, craft, life** (the second redesign, December 25, 2026). A hero stands on a ground of its own instead of floating: the rink, field or court in Sports, the floor of the gallery in Games, the stone table in Sort the Multiverse, the instrument in Health. What an app is about is drawn with real craft: solid shapes, one light from the upper left, thin dark gaps between parts. And the screen answers: parts rise as they come into view, the hero sinks away as you scroll (`.recede`, inside it; both only where the browser can tie a movement to the scroll), numbers roll, a deeper page comes from the right.
- **Glass, one level deep.** A card is `.panel` (`--glass`, `--edge`), never a card in a card; what sits in one is parted by hairlines (`--line`). A track or a field is sunken (`--sunk`), what is chosen in it is a neutral lens (`--lens`), and any-of-many chips light up pale.
- **Type makes the order, not boxes.** Each app has its cut of the same letters: `--df --dw --ds --dt` for titles, `--nf --nw --ns --nt` for large numbers, set at the top of `look.css`. Everything else is quiet. Sentence case; no capitals, no spaced-out letters, no icon or line beside a heading.
- **One centre line.** Headings (`.sec-head`, `.page-head`), heroes, tiles and numbers stand on it; only lists of things to read start at the left. Two buttons side by side are equal (`.row.pair`), one alone is full width, a short last row stands in the middle. Side padding is `--gutter`.
- **Simple screens:** one main action (`.btn.primary`), details behind a tap, no titles or explanations on tabs (they live in the guide), no screen left mostly empty. Numbers go in one strip (`.stat-tiles`), choices of one in a `.seg` or `.pick-tiles`, folds are `.fold` (a section) or `.tuck` (a line in a card), a missing thing is `.empty`.
- Controls are at least 38 px high, better 44, and each has a name: one that shows only an icon needs an `aria-label`. Reduced motion is respected everywhere. What moves for ever moves by `transform` or `opacity` only, one animation an element: anything else makes the phone work out every frame (the snow and the shimmer of pictures did, until the redesign). Curly apostrophes and quotes in everything shown.

**Fonts.** Mona Sans (`fonts/`, GitHub, SIL Open Font License, the licence beside it), one variable file with weight and width; `mona-sans-ext.woff2` holds the letters of other Latin alphabets and loads only where one appears. Sort the Multiverse adds Marcellus. `index.html` preloads the font and the service worker keeps every `woff2` with the scripts and styles.

## Traps

- `.empty` is a large block: never a state class on something small (use `.unset`, `.letter`, `.no-art`).
- `body` has no background (the page's light lies behind it), and a decorative light needs `pointer-events: none`.
- `all: unset` in a rule wipes the `display` an earlier rule gave: put it first.
- Two children of one parent must never share a React `key`: the old one stays on the page under the new one.
- A transform left on a page part breaks fixed bars and sheets inside it: animate opacity, or use a `backwards` fill only.
- `--gap-fix` only stretches backgrounds; no control may sit below the reported bottom edge (iOS can report a short screen at launch and correct it later without an event).
- "Today" is the local date, never `toISOString()`: in the evening in Canada that is already tomorrow.
- An absolutely placed element at `left: 50%` gets half the width unless it has `width: max-content`.
- A page with a `.footer-bar`, and any `.full-page`, hides the dock. Its main button must clear that bar at 390 × 763 too, what an iPhone of 844 leaves between its safe areas.
- A gradient's id is global: one drawn more than once on a page needs its own (`useId`). Name it in the drawing (`fill="url(#…)"`), never in a stylesheet. On a line that is exactly level or upright a gradient needs `gradientUnits="userSpaceOnUse"`, or the line is not drawn.
- A strip that runs to the screen's edges (`margin: 0 calc(-1 * var(--gutter))`) and shows one item in the middle needs `padding: 0 calc(50% + var(--gutter) - <half the item>)`: percent padding is measured on the parent, not on the wider strip.
- A strip that scrolls sideways sets `--rise: none`: in WebKit a scroller that rises with the page and holds a drop shadow loses its first corner.
- `position: sticky` inside a padded scroller sticks at the padding, not at the edge; an SVG laid over something needs a positioned box of its own around it; `z-index: -1` needs `isolation: isolate` on its parent.
- Rings of marks are drawn as SVG paths: the hard stops of a conic gradient are jagged.
- Read a record again just before writing it when time passed since it was read (a fetch, a timer), so nothing done meanwhile is undone.
- What a page holds is often what it was opened with (`useState(…)` from its address), so going to another view of the same page would keep the old one. The quick menu therefore opens its page afresh (`state.jump`, part of the routes' key in `AppFrame.tsx`), and a page about one thing is keyed by its `id` (`One` in Health's `routes.tsx`).
- A phone types ’ “ ” by itself: compare names with `matches`/`matcher` (or `bare`) from `Quick.tsx`, never with `toLowerCase().includes`. Everyday words for a place that is called something else ("groceries" for Shopping) stand in `also` of each app's `quick.ts`.
- A picture that arrives fades in with `!important` (`img[data-arrived]`): one with an animation of its own needs `!important` too, on a stronger selector (the exercise pictures in Health).
- A rule for all children (`.x > *`) loses to a child that begins with `all: unset`: name the parent twice (`.flick.flick > *`).

**Safari's engine** (WebKit) does these differently from Chromium. Each was a fault on the page, found by comparing the two:

- A grid item with a height in percent and an `aspect-ratio` gets a width of 0. Say its width outright; `.deck-room` in Sort the Multiverse measures the room with container units (the swipe page showed no card at all).
- A box with an `aspect-ratio` grows with a picture of `height: 100%` in it: the picture goes `position: absolute`.
- `-webkit-box-reflect` is drawn without its fade: a reflection is a second copy (`.mirror`).
- Words in a nested `overflow: hidden` are not drawn again when an ancestor goes from `visibility: hidden` to visible. Hide with `opacity`, and `inert` against fingers and screen readers (`Crown.tsx`).
- `mix-blend-mode` is not applied to a picture that moves: use real transparency.
- A canvas takes no width for its letters and shrinks a picture without averaging it: `Poster.tsx` has a face for each width and blurs by halves.
- A grid row aligned by `baseline` keeps the widths of the value it showed first. A name and a value that changes stand in a flex row (`.ls-top` in Sports).

## Checking a change

`npm run build` typechecks. Then look at it in Chromium at 360, 390 and 430 px wide, empty and full, offline, and with reduced motion. Safari's engine can be tried in a cloud session too: `apt-get install webkit2gtk-driver gir1.2-webkit2-4.1 python3-gi gir1.2-gtk-3.0`, then a small window with a `WebKit2.WebView` (from the system's own Python, under `xvfb-run`) opens a build served locally, and its pictures beside Chromium's show what differs. Its Linux build now and then leaves a rounded corner undrawn: repeat before believing. Nothing here has been tried on a real iPhone by Claude: the status bar, haptics, the share sheet, the calendar hand-over and sounds are only known to work as far as Chromium shows. Ask the owner for the version line on the Data page when a change does not seem to reach the phone.
