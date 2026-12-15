# Sort the Multiverse (Magic app)

The Commander deck sorter: projects (a Scryfall search each), one card at a time Keep / Cut / Maybe, rounds, daily goal and shuffle, printing picker, ManaBox export, news (ban list, sets). Routes `#/magic/…` (`routes.tsx`). Takes over the site root once the move to five apps is done (root `CLAUDE.md`, "Five apps").

- Logic: `store.ts` (the `api` object), `api.ts` (types), `scryfall.ts`, `cards.ts`, `query.ts`, `newcards.ts`, `news.ts`; pages in `pages/`, components in `components/`. Storage engine and the backup format: `shared/store.ts`.
- Never transform card names (accents such as Dúnedain, Mjölnir, Lothlórien, Nazgûl, Séance, Ifh-Bíff Efreet; `//` names; `&`; `_____` placeholders); check card counts after any change to card data.
- No price or popularity signal anywhere a keep/cut decision is made (owner's design principle).
- History and decisions: the root `CLAUDE.md` sections "History: first version", "Current version", "Design principle", "Basic lands", "Swipe controls", "Simplifications", "New cards", "Tokens and extras", "Magic, section 1 additions", "Project priority and art", "Retired on the owner's request", "Daily goal…", "Daily goal only on the top project", "Magic news".
- Simpler screens (owner request, December 2026: "épuré", like Duolingo, and no screen left mostly empty; the previous version is on the `before-simplify` branch): no page titles or explanation paragraphs on tabs (they live in `HelpPage.tsx`); the project page folds *Decklist export* and *Search and settings* (`details.fold`); the projects list drops *Open* and ends with `Totals` (decided today, cards kept, goal days this week; never prices or popularity).
- Planned (owner, December 2026): a cleaner, more polished look using ManaBox as the reference.
