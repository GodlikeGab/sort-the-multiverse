# Playing the decks: an idea, noted, not started

Told by the owner on December 26, 2026. **Nothing of it is built before they say go.** What they say about it later goes here too.

## What they want

- **Play a deck made in the app against computer opponents**, a whole game of Commander with its rules, turns and opponents, with "the polish and like the look and feel of like a digital card game". For the feel they named Hearthstone; for the rules, Commander as it is played in person.
- **A real game, not a free table.** Not cards put down anywhere with nothing that follows: a land tapped gives its mana, a spell costs it, the rules hold, and others play against you.
- **What for:** to test a deck before buying its cards or taking it to a table, to practise the rules, and to meet commanders and cards they have never seen. A deck that proves itself here is one to buy (its printings and prices are in the app already).
- **Brackets.** A finished deck is looked at card by card and put in its bracket, with the reasons.
- **Each opponent has its own bracket**, chosen seat by seat and free of your own: yours can be a 2 and theirs a 3, a 4 and a 1, "and see like how a game like that would plan out". The bracket is the difficulty.
- **Each opponent brings a random commander**, a new one every time until all have been seen, and a deck made for it on the spot.
- **Those decks are cohesive, at every bracket**: "I don't want to have like a commander with 99 artifacts that do nothing", but what a person would have built around that commander. The bracket decides what is allowed in it and how strong and consistent it is (combos too, where they are allowed), never whether it makes sense.
- **Movement for nearly every part of the game, not for every card**: drawing, a card arriving, tapping, attacking, blocking. The mana a land gives is seen, and floats in sight until it is spent. Casting your commander gets an effect of its own, one for all commanders. "I don't think we can add like animations and visual effects for absolutely every card."
- **Everything that happens can be opened and understood**, like the details behind a roll in Baldur's Gate 3: a record of the game, "kind of like a stack", where each result shows all that led to it: what was cast, what triggered, what changed a number, and the rule behind it in plain words. It is there to learn from, and to see whether the deck does what it was built to do.
- **For the owner alone**: not for a store, not for other people.
- The life counter, the dice and the coin (`docs/add-ons.md`) come back "eventually", for games in person. Not part of this.

## What already holds and applies here

- Nothing may sway a keep or cut decision: the bracket and what counts for it show once a deck is finished, never on a card to decide.
- It gets a place of its own; the core pages do not get busier. The dock takes tabs in pairs: a tab for playing needs a second one (the shuffle was one until December 26).
- Its look is the stone, and what moves only moves, turns and fades (`apps/magic/CLAUDE.md`). Cards whole, names as Scryfall gives them.
- No server, no account: the whole game runs on the phone.
- **This repository and the site are public**, and Wizards' [Fan Content Policy](https://company.wizards.com/en/legal/fancontentpolicy) allows no game mechanics in fan content without permission. So this part does not go in here: its code in a private repository, and what is published locked (encrypted), opened once on the phone with a code. The address of the app and its data stay as they are.

## What was found out (December 26, 2026)

**How many:** 3,763 cards can be a commander and 32,654 are legal (Scryfall, `is:commander f:commander` and `f:commander`). Three opponents a game make 1,254 games before one has to come back.

**The brackets changed on December 14, 2026** ([Wizards' update](https://magic.wizards.com/en/news/announcements/commander-brackets-beta-update-december-14-2026), [format page](https://magic.wizards.com/en/formats/commander); read through search results, since the site cannot be opened from the build machine: read both in full before writing the rules down in code). Still called a beta; the next update is said to come on March 8, 2027.

| Bracket | Game Changers | Two-card combos | Mass land denial | Extra turns |
|---|---|---|---|---|
| 1 Exhibition (about nine turns before anyone loses) | none | no | no | not more than one meant |
| 2 Battlecruiser (about eight) | none | no | no | not more than one meant |
| 3 Clash | up to 3, none of them permanent fast mana | no | no | not more than one meant |
| 4 High-Power | up to 6, at most 3 of them permanent fast mana | yes | no | yes |
| 5 Unlimited | any | yes | yes | yes |

- No limit on tutors in any bracket; Sol Ring counts for nothing. Permanent fast mana: Ancient Tomb, Chrome Mox, Gaea's Cradle, Gemstone Caverns, Grim Monolith, Lion's Eye Diamond, Mana Vault, Mishra's Workshop, Mox Amber, Mox Diamond, Mox Opal, Serra's Sanctum.
- **The list of Game Changers can be asked for:** Scryfall's `is:gamechanger` gives the 59 of December already.
- Combos: Commander Spellbook has a public API, also one that estimates a bracket. Not tried, its address is closed to the build machine.

**A referee that knows the cards** is by far the hardest part, and free ones exist. None has been run yet: this is what their own pages say.

| | Licence | Runs in a browser | Cards | Computer opponents |
|---|---|---|---|---|
| [phase.rs](https://github.com/phase-rs/phase) (first choice) | MIT or Apache 2.0 | yes, WebAssembly | 34,300 read, "thousands of cards are still unimplemented" | yes, in levels, and it looks for combos ([from a page made out of its code](https://deepwiki.com/phase-rs/phase/5.1-search-and-planning-engine)); Commander |
| [Ironsmith](https://github.com/Chiplis/ironsmith) | AGPL 3.0, parts BSL 1.1: would put this app under the same terms | yes, `ironsmith-wasm`, 85 MB unpacked | "every single card legally playable in … Commander" | none described; its latest commits work on one for duels. Up to four people |
| [Forge](https://github.com/Card-Forge/forge) | GPL 3.0 | no, Java | not looked up | yes |

**The rules themselves** are an official text file, renewed with each set ([rules page](https://magic.wizards.com/en/rules); the newest is of November 6, 2026). Rulings on a card come from Scryfall.

**Not known yet:** how large it is on a phone and how fast with four full tables, how well its computer players play against three others, which commanders and cards it really plays, and whether it tells why something happened or only that it did.

## A way to build it, each step finished before the next

1. **Try the referee**, nothing to see: four computer players with real decks, a few hundred games, measured in Safari's engine at the speed of a phone. This decides everything after it.
2. **The bracket of a finished deck**, with its reasons. Useful on its own.
3. **Decks for opponents:** the commander's own text says what it wants (a creature type, counters, tokens, lands, spells…); a skeleton every deck needs (lands, ramp, card draw, removal, sweepers) and the rest cards that serve that plan, all within the bracket and all known to the referee. The proof: let the computer play them against each other, and see that a 4 beats a 2 and that games last as long as the bracket says.
4. **The table:** you and three opponents, the whole game with its record, its movements and sounds.
5. **Learning and testing:** what can be played lights up, a rules word opens its meaning (288 of them and Wizards' rulings are set aside in `docs/add-ons.md`), a move taken back; how a deck did over its games.

A card of your own deck the referee does not know yet is named before the game, never played wrongly in silence.

## To ask the owner

- The phone upright (like the rest of the app; the advice) or sideways (like Hearthstone)?
