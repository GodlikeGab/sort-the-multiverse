# Sort the Multiverse

A Commander deck builder for your phone. It shows every card your commander could play, one at a time; you keep or cut it, temper after temper, until only your deck is left. The app is a forge: your deck stands on a black iron mold, as thick as the cards you kept, liquid metal fills one channel of it for each time you went through the cards, and flames burn behind it in the deck’s colors.

**Open it:** https://godlikegab.github.io/sort-the-multiverse/

It is a web app put on the home screen: no account, no server, and everything you do stays on the phone. Internet is only needed to search [Scryfall](https://scryfall.com) and to load pictures not seen yet.

- **iPhone (Safari):** Share → Add to Home Screen.
- **Android (Chrome):** ⋮ → Add to Home screen → Install.

## Nothing to sway you

The card you decide on shows neither what it costs nor how popular it is, and the app cannot sort by either. Every card is judged on what it does. Prices are there when you ask for them: behind the *i* of a card, where every printing stands with its market price, at the very end, once you have chosen a printing for every card of the finished deck, and in the collection, where everything is decided already.

## Four ways to forge a deck

Choose the commander, then how:

- **Hammer:** go through every card it can play, one swipe at a time (below).
- **Blueprint:** its page at [EDHREC](https://edhrec.com), to pick from: every part of it, with how many decks play a card, its synergy, lift and trend, for all decks or one theme.
- **Anvil:** type the cards in.
- **Apprentice:** say what the deck should be about (mini-games, dragons, chaos…) and get cards for it, with what every deck needs beside them; it can also finish the deck.

The last three work on the same deck, which moves to your collection at a hundred cards. What EDHREC says is never shown while you swipe.

## Sorting

**New project:** pick a commander and the pool is limited to its color identity. Narrow it with filters (text, types, colors, mana, stats, printing, legality…) or any [Scryfall syntax](https://scryfall.com/docs/syntax); the live count says how many cards match.

| | Swipe | Key |
| --- | --- | --- |
| Keep | right | `Enter` or `→` |
| Cut | left | `Space` or `←` |
| Maybe | up | `↑` or `↓` |
| Undo, without limit | the wide Undo bar | `Z` |
| Flip a double-faced card | tap the card | `F` |
| Read the card, its printings and prices | hold, or the *i* button | `I` |

- **In order** goes by card type and A–Z, or the order you choose. **Daily shuffle** deals 100 random cards you have not decided. A card decided in one is decided in the other.
- **Daily goal:** 100 new decisions on your first project, flames that rise with them, a seal of hot metal for the day, and a streak of days in a row.
- **Tempers** (a temper is once through all the cards): once every card is decided and every Maybe resolved, the kept cards become the next temper's pool. A project's page shows all its tempers in one mold, a channel of metal for each, and under it what the temper kept, left as a maybe and cut. A tap changes your mind.
- **Themes** under the commander say what the deck is about, in your own words (landfall, land recursion, creature tokens…).
- **Find** any card of the project by a part of its name, even one cut a temper ago.
- **New cards join by themselves.** On opening (at most twice a day) the app asks Scryfall for newly revealed cards that match each project, previews included. Cards that come off the ban list join too.

## Finishing

- **Basic lands, planned while you sort:** say at any time how many the deck is to have; the number of cards to keep follows, and a land can be traded for a card.
- **The hundredth card:** once what you keep fits, the deck is counted to 100: your commander, the cards you keep and the basic lands, shared out by the mana your cards cost and changed as you like.
- **Choose the printings:** every paper printing of each kept card. Once every card has one, *Deck and price* shows what the deck costs today.
- **Export to ManaBox** gives a `.txt` file or copied text, one card per line:

```
// COMMANDER
1 Lathril, Blade of the Elves

// CREATURES
1 Elvish Mystic
1 Llanowar Elves (FDC) 213

// LANDS
17 Forest
```

Foil is not marked, since ManaBox documents no mark for it.

## Search

Everything [Scryfall](https://scryfall.com) can be asked, made for a phone. Type a name, or a type, an ability, a color, a set, an artist or a deck: what the word could mean becomes a filter with one tap. The filters cover colors, types, mana, what a card does (removal, ramp, board wipe…), words, stats, sets and printings, kinds of card and land, legality, price and language, each to ask for or to leave out, and the count follows. Cards, artworks or printings; thirteen orders; rulings, legality and every printing with its price; and from a card straight into the collection or a deck.

## The collection

What you own, in four parts, each with its total worth in Canadian dollars: single **cards**, your **decks** (every project you finish stands among them by itself), **precons**, and decks for **other formats** such as Secret Lair's Dandân.

- **Cards** are found by name in the printing you have, or brought in at once: the CSV file of ManaBox, Moxfield, Archidekt or Dragon Shield, or a pasted list. What was not found is always named.
- **A new deck** comes from a precon (every official Commander deck, each card in its own printing), from a list, or card by card. Add cards, change how many, choose printings and export it like any other.

The lists of the official decks come from [magic-preconstructed-decks-data](https://github.com/taw/magic-preconstructed-decks-data).

A deck's cards stand by type, or by name, mana value, price, color, rarity or set, as pictures or as a written list, each with its price and each group with its sum.

## Sparks: the news

The next set with the days left, the Commander ban list with each change the app has seen (and a warning if a card you keep is banned), and headlines about Commander bans.

**The timeline** is a year of Magic along one line: every set and every [Secret Lair](https://secretlair.wizards.com) sale on its day, question marks where Wizards of the Coast have only said that something will come, and any year since 1993 a tap away. A set opens its revealed cards, or every print of them; a sale opens its drops with their own art and prices.

The **?** at the top opens the full guide.

## Kept simple on purpose

The app does one thing, sorting cards into a deck, and does it well. What it used to do besides (a life counter, dice, a playtest table, a glossary, a binder, a face-off, posters and more) is set aside, not lost: `docs/add-ons.md` lists each one and how to bring it back.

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
npm test          # sorting, undo, rounds, new cards, saving, backups and the export
npm run build     # typechecks, then builds into dist/
npm run deploy    # tests, builds and publishes the site (gh-pages)
```

`apps/magic/` is the app, `shared/` the layer it has in common with three other apps of the same family. Those live in their own private repositories and are published into their own folders of this site; publishing this one leaves them alone. Start with `CLAUDE.md`, then the one in the folder you are changing.

Letters: [Mona Sans](https://github.com/github/mona-sans) by GitHub and [Newsreader](https://github.com/productiontype/Newsreader) by Production Type, both under the SIL Open Font License (their licences stand beside the files).

Card data and pictures come from Scryfall, whose [API guidelines](https://scryfall.com/docs/api) the app follows. Sort the Multiverse is unofficial fan content, not approved or endorsed by Wizards of the Coast. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.
