# The shared layer

The same code in the four app repositories (Health, Games, Sports, Sort the Multiverse). Every file here is identical in all four, this one included, except `styles.css` and `polish.css`, of which each repository keeps its own copy with only the rules it uses. **A change to any other file belongs in all four**: make it once, copy the file to the other three, build all four, publish all four. When the owner asks for something "in every app", that is what it means. `cmp` the folders before committing.

`magic.ts` and `store.ts` name Magic's record types in every app because the backup format grew from them. Nothing here imports from `apps/`.

## Start-up and frame

- `app.ts`: which app this build is (`APP_ID`), `APPS` with each app's `collections`, `DB_NAME`, `lsKey`, the gist file name. The same union of all apps in every repository.
- `boot.tsx`: starts an app and holds the small services that listen to the whole document: `initFeel` (presses, ripples, haptic tick, sounds), `ScrollKeeper` (a new screen opens at its top, Back returns to where it was left), `initEdgeBack` (swipe from the left edge, installed app only), `initPops` (numbers that change in place), `initSnow` (December 1 to January 6). A new pressable control goes in both `TOUCHABLE` and `PRESSABLE`.
- `AppFrame.tsx`: header (a round button, the app's name, the round ?), routes, the dock (half the tabs on each side of the logo, so an even number of tabs). Holds `QuickMenu`, `FreshHost` and `SayHost`. `useDay` rebuilds the page when the local day changes, so a resumed app never shows yesterday. A tab's icon comes from its label (`TAB_ICONS` in `icons.tsx`).
- `later.tsx`: `later(() => import('./Page').then((m) => m.Page))` keeps a page out of the first download; `loadRest` fetches them all shortly after start. `initStale` reloads once when an old page asks for a file that is gone.
- `launch.ts` (opening moment), `viewport.ts` (iPhone screen height, `--app-h`, `--gap-fix`).
- `sw.js`: service worker template (`vite.config.ts` fills in the app, the folders to leave alone and the list of files). Saves every script and style of the version, so pages never opened still work offline, and up to 320 pictures from other sites. Bump `CACHE` when changing it.

## Data

- `store.ts`: the engine. One IndexedDB database per app; snapshots, backup files, restores. Changing the shape of stored data needs a version bump with a migration in `getDb()`; a new optional field needs none.
- `db.ts`: the `items` collections (`list`, `get`, `put`, `putMany`, `remove`, `useCollection`, `useDoc`). A new collection must be added to `APPS[…].collections`, or it is never backed up. Names starting with `cache:` hold what can be fetched again and are never backed up; `tidyCache` drops old answers once a week.
- `autosave.ts`: a snapshot about 20 s after a change and on leaving, then the GitHub gist when connected. Never change these rules: an empty app never uploads; another device's backup is never overwritten without a choice, so GitHub is looked at before an upload when the last look is over 15 minutes old; a phone that suddenly holds less than half of what it last uploaded asks too (`conflict.shrunk`; call `expectLess` before a large delete made on purpose); a safety copy is kept before a delete or a restore. `soft` errors (no connection) are tried again by themselves; `needsLook` decides the red dot on the Data button.
- `BackupPage.tsx`: the Data page (three arcs, one per copy of the data). *Get the newest version* asks the server first, then clears this app's own saved files only and has the service worker keep them again (`postMessage('fill')`).

## Building blocks

- Sheets and words: `Modal.tsx` (pull down, Escape, back; a press must begin outside to close it; a screen reader names it by its first heading, or by `data-sheet` on something inside), `say.tsx` (`say(text, undo?)` for one line above the dock, `ask`, `askText`; never the browser's own boxes), `Fresh.tsx` (what's new, from the app's `fresh.ts`; a new list needs a new `id`).
- Pieces: `bits.tsx` (`CountPill`, `Trouble` for anything that could not be fetched, `Gone` for a page whose thing no longer exists), `Flick.tsx` (large cards one at a time), `Story.tsx` (full screens that move on by themselves), `Guide.tsx` and `HelpCommon.tsx` (the guide), `LineChart.tsx` (`LineChart`, `Spark`), `Quick.tsx` (quick menu: hold the logo, or tap it on Home; the app's `quick.ts` gives shortcuts and `find`; results open through links such as `?ex=` or `?game=`, read once and cleared).
- Pictures: `Tilt.tsx` (a card you can tip), `fly.ts` (a tapped picture flies into the element marked `data-fly` that shows it), `Poster.tsx` (pictures drawn on a canvas to share), `burst.ts` (sparks, for real accomplishments only).
- Handing over: `share.ts` (share sheet, else a download or the clipboard), `ics.ts` (events with alerts for the phone's calendar, the only way to remind while the app is closed).
- Senses: `sound.ts` (synthesized, off with the Sounds switch), `awake.ts` (`useAwake`), `pull.ts` (`usePull`, pull down to refresh), `glide.ts` (the lit capsule slides between choices), `decor.ts` (icons on headings, buttons and empty lines chosen from their words: add words to `HEADINGS`, `BUTTONS`, `EMPTY`; inline icons are `<span className="ink" data-ico="…" />`, names in `PATHS`).
- `relay.ts`: the Jina Reader, for sites that do not let a browser read them. It sees the addresses asked for, never anything about the owner. Requests stand in one line, at most about 20 a minute; pass `first` for what someone is waiting for.
- `hooks.ts`: `useDebounced`, `copyText`, `scrub` (a finger sliding along equal bars).

## The look

True black, cyan, neon. Styles load in this order: `styles.css`, `polish.css`, `premium.css`, `finish.css`, `stage.css`, then the app's `look.css`; app-specific looks go only in `look.css`. The rules the owner asked for:

- Everything stands on one centre line. Side padding is `--gutter`. Headings are `.sec-head`, centred between two short lines. Two or more buttons side by side are equal (`.row.pair`), a single one is full width. A thing alone in a row, a short last row included, stands in the middle. Heroes and cards read down the centre; only lists of rows read from the left.
- Simple screens: one main action, details behind a tap, no page titles or explanations on tabs (they live in the guide), no screen left mostly empty.
- Folds: `.folds` / `.fold` for a section, `.tuck` for a small one inside a card, `.chev` for a drawn chevron. Counted choices are `.pick-tiles`. A sheet led by a picture starts with `.sheet-hero`.
- Each tab has its own light, `--glow`, set in `look.css` from `html[data-tab='…']`; buttons stay cyan.
- Every control has a name: one that shows only an icon or a sign needs an `aria-label`.
- Reduced motion is respected everywhere. Controls are at least 38 px high, better 44.
- Curly apostrophes and quotes in everything shown.

## Traps

- `.empty` is a large block: never a state class on something small (use `.unset`, `.letter`, `.no-art`). `.tile` is a Magic card's shape: anything else with that class sets `aspect-ratio: auto`.
- A tinted card with a gradient border needs opaque background colours. A decorative light needs `pointer-events: none`.
- A transform left on a page part breaks fixed bars and sheets inside it: animate opacity, or use a `backwards` fill only.
- `--gap-fix` only stretches backgrounds; no control may sit below the reported bottom edge (iOS can report a short screen at launch and correct it later without an event).
- "Today" is the local date, never `toISOString()`: in the evening in Canada that is already tomorrow.
- An absolutely placed element at `left: 50%` gets half the width unless it has `width: max-content`.
- A page with a `.footer-bar`, and any `.full-page`, hides the dock.
- Read a record again just before writing it when time passed since it was read (a fetch, a timer), so nothing done meanwhile is undone.

## Checking a change

`npm run build` typechecks. Then look at it in Chromium at 360, 390 and 430 px wide, empty and full, offline, and with reduced motion. Nothing here has been tried on a real iPhone by Claude: the status bar, haptics, the share sheet, the calendar hand-over and sounds are only known to work as far as Chromium shows. Ask the owner for the version line on the Data page when a change does not seem to reach the phone.
