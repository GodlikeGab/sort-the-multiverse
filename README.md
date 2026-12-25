# Sort the Multiverse

A Commander deck builder for your phone. It shows every card your commander could play, one at a time; you keep or cut it, round after round, until only your deck is left. Then it helps you play it. Your deck stands on an engraved stone table, as thick as the cards you kept, and you can turn it in your hand; the table’s hundred marks light up with the day’s decisions.

**Open it:** https://godlikegab.github.io/sort-the-multiverse/

It is a web app put on the home screen: no account, no server, and everything you do stays on the phone. Internet is only needed to search [Scryfall](https://scryfall.com) and to load pictures not seen yet.

- **iPhone (Safari):** Share → Add to Home Screen.
- **Android (Chrome):** ⋮ → Add to Home screen → Install.

## Nothing to sway you

The app never shows what a card costs or how popular it is while you decide, and it cannot sort by either. Every card is judged on what it does. Prices appear in one place: at the very end, once you have chosen a printing for every card of the finished deck.

## Sorting

**New project:** pick a commander and the pool is limited to its color identity. Narrow it with filters (text, types, colors, mana, stats, printing, legality…) or any [Scryfall syntax](https://scryfall.com/docs/syntax); the live count says how many cards match.

| | Swipe | Key |
| --- | --- | --- |
| Keep | right | `Enter` or `→` |
| Cut | left | `Space` or `←` |
| Maybe | up | `↑` or `↓` |
| Undo, without limit | the wide Undo bar | `Z` |
| Flip a double-faced card | tap the card | `F` |
| Read the card | hold, or the *i* button | `I` |

- **In order** goes by card type and A–Z, or the order you choose. **Daily shuffle** deals 100 random cards you have not decided. A card decided in one is decided in the other.
- A quick flick decides as well as a long swipe.
- **By theme:** *Find a card* reads the words on cards too: type “landfall”, then swipe just those.
- **Daily goal:** 100 new decisions on your first project, a mark of the table for each, and the week as rings.
- **Notes** on any card come back with it in the next round.
- **Rounds:** once every card is decided and every Maybe resolved, the kept cards become the next round's pool.
- **Kept cards:** counts by type, a ring binder of nine cards to a page, a face-off between two cards of the same type drawn at random, and the whole deck as a poster.
- **New cards join by themselves.** On opening (at most twice a day) the app asks Scryfall for newly revealed cards that match each project, previews included. Cards that come off the ban list join too.

## Playing

- **Playtest:** from 20 kept cards, put the deck on the table: draw, play, tap, make tokens. Basic lands fill the open slots.
- **Life counter** for 2 to 6 players around one phone: life, commander damage, poison, tax, dice that roll over the table, and a record of your games.
- **Card words:** 288 rules words in one plain sentence each, without internet, with the letters on a rim to run a finger along.

## Finishing

- **Pick printings:** every paper printing of each kept card. Mark the ones you own; once every card has one, *Deck and price* shows what is left to buy.
- **Export to ManaBox** gives a `.txt` file or copied text, one card per line:

```
// COMMANDER
1 Lathril, Blade of the Elves

// CREATURES
1 Elvish Mystic
1 Llanowar Elves (FDC) 213
```

Basic lands are not tracked; add them in ManaBox. Foil is not marked, since ManaBox documents no mark for it.

## News

The next set with every card revealed so far and which ones fit your commander, the Commander ban list with each change the app has seen (and a warning if a card you keep is banned), and headlines about Commander bans.

Hold the logo on any page (or tap it on Home) to find any card of any project, or type *roll 2d6* or *who starts*. The **?** at the top opens the full guide.

## Your data

1. **On the phone at once:** every swipe is saved the moment you make it.
2. **Snapshots on the phone:** the latest state, one a day for five days, and one before anything is deleted or restored.
3. **A copy outside the phone, if you want it:** *Data → Create an access token on GitHub*, leave only **gist** ticked, no expiration, paste it back. The app then keeps a copy in a secret gist of your own account.

An empty app never overwrites a backup, and a backup made by another device is never overwritten without asking. *Backup file* saves a copy by hand. Removing the app from the home screen removes its data, so turn on the third one first.

## For whoever works on the code

React, TypeScript and Vite; no backend.

```
npm install
npm run dev       # http://localhost:5173
npm run build     # typechecks, then builds into dist/
npm run deploy    # builds and publishes the site (gh-pages)
```

`apps/magic/` is the app, `shared/` the layer it has in common with three other apps of the same family. Those live in their own private repositories and are published into their own folders of this site; publishing this one leaves them alone. Start with `CLAUDE.md`, then the one in the folder you are changing.

Letters: [Mona Sans](https://github.com/github/mona-sans) by GitHub and [Marcellus](https://fonts.google.com/specimen/Marcellus) by Astigmatic, both under the SIL Open Font License (their licences stand beside the files).

Card data and pictures come from Scryfall, whose [API guidelines](https://scryfall.com/docs/api) the app follows. Sort the Multiverse is unofficial fan content, not approved or endorsed by Wizards of the Coast. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.
