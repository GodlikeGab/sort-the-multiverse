# Games app

Library (Playing, Backlog, Wishlist, Completed), game search (Wikipedia/Wikidata plus Steam through the Jina relay), release calendar with DLC and updates, news (official Steam posts, then press), setup list. Routes `#/games/…` (`routes.tsx`); data in `data.ts`, pages in `Games.tsx`, guide in `Help.tsx`. Collections: `games`, `setup` (caches `cache:gameevents`, `cache:gamenews`); listed in `shared/app.ts`, add new ones there.

History and decisions: the root `CLAUDE.md` sections "Data sources and their limits", "Game search without a key", "Steam in game search", "Tabs, calendar and news" (4–5), "Calendar as a month grid", "Calendar labels", "Game news, official first". To be fleshed out later with the owner.
