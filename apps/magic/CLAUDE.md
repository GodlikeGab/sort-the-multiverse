# Sort the Multiverse: how it works now

The Commander deck sorter and the table it is played at. Routes `#/magic/…` (`routes.tsx`): Home, Projects, a project (swipe, a round's lists, printings, playtest), Shuffle, Play (life counter, card words), News, a set, and the guide. Heavy pages load `later`. Records: Magic's own stores (`projects`, `cards`, `rc`, `log`: types in `shared/store.ts` and `shared/magic.ts`) and the collection `mtggames` (finished games, backed up). Caches: `cache:magic`. How it got here is in `docs/history.md`.

**Its look** (`look.css`; the shared part is `shared/ui.css`): the engraved table. The card is the hero, whole and large, and lights the page (`Light`, `Stack` and `useBehind` in `components/Deck.tsx`: the deck's card with the last two kept cards behind it); names are set in Marcellus (`fonts/`, SIL Open Font License), figures in Mona Sans. Keep, Maybe and Cut are the only colours that mean something. Leads are `.lead`, one large figure `.figure`, round actions `.quick-tiles.acts`, rows `.rows`, one-line notices `.slip`.

**The table** (`components/TableTop.tsx`) is what everything stands on: dark stone with a rosette and a hundred marks cut into it, seen from a chair, or from above with `flat`. `OnTable` puts a deck or a set's sign on it, `Medallion` a figure in its middle, `Marks` is its ring alone, small. The lit marks always count something: today's decisions on Home, a round's share in Projects and on a project, the days left before a set, the cards left in the library of a playtest; the stones in the front are the deck's colours. The lights are a picture of their own, so only they are drawn again while they move. `Emblem.tsx` has a sign for each card type (made with `shared/drawn.tsx`), used wherever a type is counted; `Threads.tsx` draws a round as threads, the kept ones drawn together, the cut ones falling away.

## Decisions of the owner (keep them)

- **Nothing may sway a keep or cut decision.** No price, no popularity or rank, no mana curve, anywhere a card is decided, listed or counted. Prices exist in one place: the printing picker's Deck tab, once every card has a printing. The builder's price filter only defines the pool. The playtest and the face-off give no advice.
- **Card names are shown exactly as Scryfall gives them**: accents (Dúnedain, Mjölnir, Lothlórien, Nazgûl, Séance, Ifh-Bíff Efreet), `//` names, `&`, `_____` placeholders. Accents may be ignored for matching only. Check card counts after any change to card data.
- Every deck is 100 cards. Basic lands are not tracked: they are added in ManaBox at the end. No target, no "too many cards".
- A card is shown whole, never a crop (small thumbnails may use the art).
- One daily goal, 100 new decisions, on the first project in the priority order. Goal days count from Monday, January 4, 2027 (`GOAL_FROM`). No streak counter, no notification.
- No round direction buttons on the swipe page: small reminders, a wide Undo bar, an *i*.
- A card cut from the deck stays in the log: undo has no limit within a round.

## Storage (`store.ts`, the `api` object)

- One record per card per round (`Rc`), one log entry per decision. Every change goes through `inLine`, one queue, so two at once cannot undo each other. A slow check reads the project again just before writing.
- `api.swipe`, `undo`, `takeBack` (undo for one card), `queue` (modes `swipe`, `maybe`, `session`, with a type or `words`), `startShuffle` (100 random undecided cards), `nextRound`, `findCards`, `textCards`, `keptAmong`, `setNote`, `recentDecisions`, `exportDeck`.
- Optional fields of a project, no database version needed: `session`, `daily`, `goalDays`, `byDay`, `priority`, `art`, `printings`, `notes`, `bansKey`, `scannedAt`, `lastAdded`.
- *Bad* cards are gone: old databases and backups turn them into Cut (`getDb`, `restoreSnapshot`). The empty `bad` store stays.

## Pages

- `pages/Start.tsx` (Home: the first project with its goal, the others as rows, the next set, the week), `Home.tsx` (Projects: a shelf to flick, `Order`, totals, `BackupLine`), `NewProject.tsx` with `SearchBuilder.tsx` and `query.ts`, `ProjectPage.tsx` (This round, Kept cards, Settings), `Swipe.tsx` with `SwipeDeck.tsx` (a card leans the way it is carried and turns about the point it is held by; a quick throw decides as well as a long drag; the card takes the room between the pills and the piles, which `.deck-room` measures, its width said outright because Safari's engine gives it none otherwise; the round's end is an ordinary page of `Swipe.tsx`), `RoundPage.tsx` (the lists), `PrintingsPage.tsx` (Card by card, The deck).
- A project's pieces: `FindCard.tsx` (by name or words on the card, then swipe only those: `?words=`), `Progress.tsx`, `Recent.tsx`, `Binder.tsx`, `FaceOff.tsx` (pairs of one type, by chance only), `RoundStory.tsx`, `DeckPoster.tsx`, `ArtPicker.tsx`, `CardModal.tsx` (a card laid out as a card, rulings, note, words on it), `Shared.tsx` (`moveCard`, `Tally`, `SwipeButtons`, lists, the week, export).
- **Play** (`Play.tsx`, `play/`; its styles are in `look.css` too): `game.ts` keeps every event of a game in order and works out the totals, so undo is exact; the game on the table survives a reload, a finished one goes to `mtggames`. The Play tab shows the pod from above (`SeatMap`); the stone in the middle opens *The table* (starting life, how you sit, your deck). `Counter.tsx` (the life counter, several fingers at once), `Dice.tsx`, `Played.tsx` (a game read back, its picture). `solitaire.ts` and `Table.tsx`: the playtest, 20 to 99 kept cards, blank basics up to 99; it tracks cards only, no rules.
- `glossary.ts`: 288 rules words in one sentence each, written by hand against Wizards' reminder text. `Words.tsx` lists them, offline, with the letters cut into a rim under the header that turns with the page or under a finger.
- `quick.ts`: "roll 2d6", "flip a coin", "who starts", "swipe", any card of any project.

## Scryfall

- Straight from the browser, one queue, 100 ms apart (`scryfall.ts`). When testing, ask at most one search a second and stop at a 429.
- A query naming a card id (every commander project has `-oracleid:<commander>`) makes Scryfall stop hiding tokens and emblems: `isRealCard` filters every result before it is stored. Test query changes with a commander set.
- **New cards** (`newcards.ts`, `api.scanNewCards`): on opening, at most every 12 hours per project, the search is asked again with `date>=` 45 days before the project began, and legality widened to cards not yet released (previews are marked not legal until release day). New ones join the current round, marked *New*. A card already in the pool keeps the picture you know: only the same printing, or a preview a check added in the last 120 days, is brought up to date (`addFound`). When the ban list changes, the whole search runs once more, and unbanned cards join, marked *Unbanned*.
- **News** (`news.ts`): sets, the ban list compared with the last one seen (changes are dated from the first check on the phone), headlines about Commander bans through the relay, never about prices. `bans.ts` warns when a kept card is banned.
- The export is `1 Name (SET) number` under `// SECTION` lines, the form ManaBox documents. It documents no mark for foil, so none is written.
