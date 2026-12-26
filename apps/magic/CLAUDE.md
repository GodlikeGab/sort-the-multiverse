# Sort the Multiverse: how it works now

The Commander deck sorter. Four tabs and Home: **Projects**, **Shuffle**, **Kept**, **News**; plus a project, swiping, a round's lists, printings, a new project and the guide. Routes `#/magic/…` (`routes.tsx`; `MOVED` leads the addresses of older versions somewhere). Heavy pages load `later`. What was set aside, and how to bring it back, is in `docs/add-ons.md`; how it all got here in `docs/history.md`.

Records: Magic's own stores (`projects`, `cards`, `rc`, `log`: types in `shared/store.ts` and `shared/magic.ts`) and the collection `mtggames` (games played, from a part set aside: kept and backed up, not shown). Caches: `cache:magic`.

**Its look** (`look.css`; the shared part is `shared/ui.css`): the engraved table. The card is the hero, whole and large, and lights the page (`Light`, `Stack` and `useBehind` in `components/Deck.tsx`: the deck as a block of cards, as thick as what it holds, the last two kept cards fanned out behind it). What could be held is a solid that turns (`shared/Solid.tsx`): the deck, a card in its sheet (its real other side, or a card back; `foil` runs with the light), a set's sign cast in metal (`SetSign`). A picture still on its way never shows a card back; names are set in Marcellus (`fonts/`, SIL Open Font License), figures in Mona Sans. Keep, Maybe and Cut are the only colours that mean something. Leads are `.lead`, one large figure `.figure`, round actions `.quick-tiles.acts`, rows `.rows`, one-line notices `.slip`.

**The table** (`components/TableTop.tsx`) is what everything stands on: dark stone with a rosette and a hundred marks cut into it, seen from a chair, or from above with `flat`. `OnTable` puts a deck or a set's sign on it, `Medallion` a figure in its middle, the swipe page its pile of cards, `Marks` is its ring alone, small. The lit marks always count something: today's decisions on Home, a round's share in Projects and on a project, the days left before a set; the stones in the front are the deck's colours. The lights are a picture of their own, so only they are drawn again while they move. `Threads.tsx` draws a round as threads, the kept ones drawn together, the cut ones falling away.

## Decisions of the owner (keep them)

- **Nothing may sway a keep or cut decision.** No price, no popularity or rank, no mana curve, anywhere a card is decided, listed or counted. Prices exist in one place: the printing picker's Deck tab, once every card has a printing. The builder's price filter only defines the pool. A test reads the pages for it.
- **Card names are shown exactly as Scryfall gives them**: accents (Dúnedain, Mjölnir, Lothlórien, Nazgûl, Séance, Ifh-Bíff Efreet), `//` names, `&`, `_____` placeholders. Accents may be ignored for matching only. Check card counts after any change to card data.
- Every deck is 100 cards. Basic lands are not tracked: they are added in ManaBox at the end. No target, no "too many cards".
- A card is shown whole, never a crop (small thumbnails may use the art).
- One daily goal, 100 new decisions, on the first project in the priority order. Goal days count from Monday, January 4, 2027 (`GOAL_FROM`). No streak counter, no notification.
- No round direction buttons on the swipe page: small reminders, a wide Undo bar, an *i*.
- A card cut from the deck stays in the log: undo has no limit within a round.

## Storage (`store.ts`, the `api` object)

- One record per card per round (`Rc`), one log entry per decision. Every change goes through `inLine`, one queue, so two at once cannot undo each other. A slow check reads the project again just before writing.
- Deciding: `swipe`, `undo`, `takeBack` (undo for one card), `queue` (modes `swipe`, `maybe`, `session`, with a type), `startShuffle` (100 random undecided cards), `nextRound`, `reorder`. Reading: `roundCards` (one list of a round, by type, a part at a time), `findCards` (by name, in every round), `keptAmong`, `rounds`, `deckCards`, `exportDeck`.
- **A backup holds no card texts.** After a restore `fillCards` fetches them by id, at once and again whenever the app opens or comes back online; until then a card stands there by its name (`Card.waiting`), so nothing is missing from a list. A card Scryfall no longer knows keeps its name for good.
- Optional fields of a project, no database version needed: `session`, `daily`, `goalDays`, `byDay`, `priority`, `art`, `printings`, `notes`, `bansKey`, `scannedAt`, `lastAdded`.
- *Bad* cards are gone: old databases and backups turn them into Cut (`getDb`, `restoreSnapshot`). The empty `bad` store stays.

## Pages

- `pages/Start.tsx` (Home: the first project with its goal and its two ways into swiping, the week, the others as rows, a banned card you keep), `Home.tsx` (Projects: a shelf to flick, `Order`, `BackupLine`), `NewProject.tsx` with `SearchBuilder.tsx` and `query.ts` (the commander first, then the count, the name; order and filters in folds), `ProjectPage.tsx` (its round, new cards, earlier rounds, settings, one under the other).
- `Swipe.tsx` with `SwipeDeck.tsx`: a card leans the way it is carried and turns about the point it is held by; a quick throw decides as well as a long drag; the card takes the room between the pills and the piles, which `.deck-room` measures, its width said outright because Safari's engine gives it none otherwise. The Shuffle tab is this page for the first project. The round's end is an ordinary page of `Swipe.tsx`, its actions right under the title. One that could not be saved comes back on the pile.
- `Cards.tsx`: the four lists of a round (Kept, Maybe, Cut, Left) by card type, cards fetched as one scrolls, and *Find a card* by name. The Kept tab is this page for the first project; `RoundCards` for any round. The export and *Choose the printings* stand here.
- `PrintingsPage.tsx`: Card by card, then The deck. `CardModal.tsx`: a card in the hand and written out as a card; a note written before shows and can be changed. `Shared.tsx`: `moveCard`, `Tally`, `SwipeButtons`, the goal, the week, the export.
- `MagicNews.tsx`: the next set, bans, headlines, the other sets (each opens on Scryfall).

## Scryfall

- Straight from the browser, one queue, 100 ms apart (`scryfall.ts`). When testing, ask at most one search a second and stop at a 429.
- A query naming a card id (every commander project has `-oracleid:<commander>`) makes Scryfall stop hiding tokens and emblems: `isRealCard` filters every result before it is stored. Test query changes with a commander set.
- **New cards** (`newcards.ts`, `api.scanNewCards`): on opening, at most every 12 hours per project, the search is asked again with `date>=` 45 days before the project began, and legality widened to cards not yet released (previews are marked not legal until release day). New ones join the current round, marked *New*. A card already in the pool keeps the picture you know: only the same printing, or a preview a check added in the last 120 days, is brought up to date (`addFound`). When the ban list changes, the whole search runs once more, and unbanned cards join, marked *Unbanned*.
- **News** (`news.ts`): sets, the ban list compared with the last one seen (changes are dated from the first check on the phone), headlines about Commander bans through the relay, never about prices. `bans.ts` warns when a kept card is banned.
- The export is `1 Name (SET) number` under `// SECTION` lines, the form ManaBox documents. It documents no mark for foil, so none is written.

## Tests (`tests/`)

`sorting.test.ts` (a project's cards, each decision, undo, rounds, the shuffle, the goal, new and unbanned cards), `deck.test.ts` (the export, a restore without a connection, nothing that sways). `scryfall.ts` is a Scryfall for the tests: cards with the names that go wrong most easily.
