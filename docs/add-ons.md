# Set aside, not lost

On December 25, 2026 the owner asked to go back to what the app is for and to make that rock solid before adding anything ("I want the foundation to be rock solid before starting with add ons"). What they had asked for stayed. What Claude had added on its own is listed here. **Nothing was deleted from the phone:** games played, notes on cards and the printings marked as owned stay in the database and in every backup.

**All of it is in git, working, at commit `396c4f0`** (`git show 396c4f0:apps/magic/play/Counter.tsx`, or `git worktree add ../magic-before 396c4f0` to run that version beside this one).

## How one comes back

1. Only when the owner asks for it, one at a time.
2. Take its files from `396c4f0`, then adapt them: the shared layer has moved on since (icons are named where they are used, `change` and `useTyped` for saving, `find.ts` instead of `Quick.tsx`, no `.full-page`), and *Kept cards* is `Rounds.tsx` on the project's page and `Cards.tsx` behind it. Its styles are in `look.css` and, for shared parts, `ui.css` of that commit.
3. It gets a place of its own behind a tap. The core pages (Home, Projects, a project, swiping, News) do not get busier. What can be pressed, held or lit follows *the stone* (`apps/magic/CLAUDE.md`).
4. A test for what it counts or saves, a line in the guide, `README.md` and `apps/magic/CLAUDE.md`, and its line here goes.

## The list

| What | What it did | Files at `396c4f0` | Data, still there |
|---|---|---|---|
| **Life counter** | 2 to 6 players around one phone: life, commander damage, poison, tax, the end of a game | `pages/Play.tsx`, `play/Counter.tsx`, `play/game.ts` | the game on the table in localStorage |
| **Dice and coin** | Solids thrown over the table | `play/Dice.tsx`, `play/Tumble.tsx` | – |
| **Games played** | Who won, with which deck, everyone's life as lines, a picture of it | `play/Played.tsx` | `mtggames` |
| **Playtest** | From 20 kept cards: draw, play, tap, make tokens | `play/Table.tsx`, `play/solitaire.ts` | – |
| **Card words** | 288 rules words in one sentence each, on a card's sheet and as a list | `glossary.ts`, `pages/Words.tsx`, `components/CardModal.tsx` | – |
| **Rulings** | Wizards' rulings on a card's sheet | `components/CardModal.tsx`, `scryfall.ts` | – |
| **New notes** | *Add a note* on a card (one written before still shows, and can be changed) | `components/CardModal.tsx` | `notes` of a project |
| **Swiping by words** | *Find a card*, then *Words on it*: swipe only the cards that say "landfall" | `components/FindCard.tsx`, `pages/Swipe.tsx` (`?words=`), `store.ts` (`textCards`) | – |
| **Face-off** | Two kept cards of one type, drawn at random: tap the one that stays | `components/FaceOff.tsx` | – |
| **Binder** | The kept cards nine to a page, in rings | `components/Binder.tsx` | – |
| **Poster** | The whole deck in one picture | `components/DeckPoster.tsx`, `shared/Poster.tsx` | – |
| **The story of a round** | What was looked at, cut and kept, a screen at a time | `components/RoundStory.tsx`, `shared/Story.tsx` | – |
| **Last decisions** | The last 30 cards decided, to change one (undo is still without limit) | `components/Recent.tsx` | – |
| **Type rings and signs** | A sculpted sign for each card type, a ring for its share | `components/Progress.tsx` (`TypeRings`), `components/Emblem.tsx`, `drawn/signs.ts`, `clay/` | – |
| **The pace** | The last two weeks as bars and when the round ends at that pace | `components/Progress.tsx` (`Pace`) | `byDay` of a project |
| **I own it** | A mark on a printing, and what is left to buy (prices themselves are back, behind the *i*) | `pages/PrintingsPage.tsx` | `own` on a printing |
| **A set's own page** | Every card revealed, which ones fit your commander | `pages/SetPage.tsx` (a set opens on Scryfall now) | – |
| **On Home** | The next set and the latest ban change (both are in News) | `pages/Start.tsx` | – |
| **Quick menu** | Hold the logo to find a card, or type "roll 2d6" | `quick.ts`, `shared/Quick.tsx` | – |

Never, whatever comes back: a price, a popularity or a rank on the card to decide, in a list or in a count. (Prices of each printing stand behind the *i* of a card, where the owner asked for them.)
