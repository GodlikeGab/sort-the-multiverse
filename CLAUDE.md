## How to work on this repo (owner instruction, December 2026)

This repository is **Sort the Multiverse** (the Magic app) only. Make every change the owner asks for directly on `main`: no new branches, no asking which branch to use. When a change is done and tested, commit it, push `main` and publish it (`npm run deploy`) right away, without asking first.

**Each app is its own repository (owner request, December 2026).** The owner wanted every app to be a separate project they pick when starting a chat, so the other four moved out: `GodlikeGab/games`, `GodlikeGab/sports`, `GodlikeGab/health` and `GodlikeGab/organization` (private), each with its own `CLAUDE.md` and a copy of this file as `docs/combined-repo-notes.md`. They were copied from commit 9dd4e45; their history before that stays here. `shared/` was copied into each, so a change to shared code here no longer reaches them (and theirs not this one): when the owner asks for something "in every app", each repository needs it. The `app/*` branches (labels that picked an app when all five lived here) are no longer used.

**Publishing.** Every app is still served from this repository's `gh-pages` branch at the same address as before, so the installed apps and their data on the phone are unchanged: Sort the Multiverse at the root, the others in `games/`, `sports/`, `health/`, `organization/`, each published from its own repository into its own folder. `scripts/deploy.mjs` here replaces everything on the branch except those four folders, and never force-pushes (it publishes only what is committed; `npm run deploy -- --dry-run` shows the change and pushes nothing). The service worker at the root still skips those folders (`SUBAPPS` in `vite.config.ts`); keep that. `play/` is reserved in the same way, for the page published from `GodlikeGab/multiverse-play`. Never move an app's address, manifest id, database or backup names: the installed app and its data are tied to them.

**Organization taken off the site (owner request, December 2026: "we'll focus on the interests for now").** The `organization/` folder was removed from `gh-pages`; the code stays in `GodlikeGab/organization`, and running its `npm run deploy` puts it back at the same address. `OTHER_APPS` in `scripts/deploy.mjs` and `SUBAPPS` in `vite.config.ts` still list it on purpose, so that folder stays reserved.

## What this app is for (owner, December 25, 2026)

"I'm starting to feel like there are too many features. Reevaluate and stick to the essential purposes of each apps, and then refine those as well as the presentation. I want the foundation to be rock solid before starting with add ons." So this app does one thing: **sort every card a commander could play into a deck of 100**, from the search to the export (and, since December 27, 2026, three other ways to build one from its commander: `apps/magic/CLAUDE.md`, *Decisions of the owner*), with the daily shuffle, the basic lands planned on the way, the rounds with their cards, the printings with their prices, and the news of bans and sets. Beside the projects it keeps **a collection** (owner, December 27, 2026): single cards, decks, precons and decks for other formats, with what they are worth. What the owner had asked for stayed; what Claude had added on its own was set aside (`docs/add-ons.md`: what, where its code is, what it needs to come back).

From now on: refine what is there. Build something new only when the owner asks for it, one thing at a time, finished and tested before the next; an idea is said in words, not built. Nothing that comes back may make a core page busier: it gets its own place behind a tap.

**One app at a time (owner, December 26, 2026):** "Let's really build one app at a time", and this is the first. What they asked for then is in `apps/magic/CLAUDE.md`, *Decisions of the owner*.

**One section at a time, each with a green light first (owner, December 27, 2026):** "Before you start working on anything, I'd like to give you the green light first"; "not only one app at a time, but like one section of each app at a time." So: say in a few plain words which section comes next and exactly what it will hold, wait for a clear yes, build that and nothing beside it, show it, and stop. A broad request ("polish everything", "redesign") is answered with such a proposal, never with a round of new features. Ideas may be talked about at any time, also while work goes on; talking about one is no green light.

## What is where

- `apps/magic/`: the app. **Read `apps/magic/CLAUDE.md` before changing a page**: how each part works now, and the owner's decisions about it (nothing may sway a keep or cut decision).
- `shared/`: what the four apps have in common. **Read `shared/CLAUDE.md` before changing the look, a sheet, storage or anything there**: the building blocks, the rules of the look, the traps. Its files are the same in the four repositories, so a change there belongs in all four.
- `drawings/iron.py`: the iron of the app (molds, plates, ledges, edges, the back of a card), modeled and lit in Blender (`pip install bpy`), `signs.py` the signs of the taskbar; `iron.sh` draws all of it, `maps.py`, `parts.py` and `flow.mjs` make the files in `apps/magic/iron/`.
- `drawings/chest.py`: the chest on the empty shelf of the Collection, made in the same way, saved as `apps/magic/chest.webp`.
- `icons/magic/`: icons and logo (`node scripts/icons.mjs` draws them from `shared/logos.tsx`). `vite.config.ts`: the build, the manifest, the service worker. `scripts/deploy.mjs`: publishing. `scripts/lists.mjs` (`npm run lists`): brings the sets, Secret Lair sales and official decks up to today; it runs once a week by itself and commits to `main`, so pull before starting.
- `docs/add-ons.md`: everything set aside, and how to bring one back.
- `GodlikeGab/multiverse-play` (a private repository): playing with the finished decks. Attach it and read its `CLAUDE.md` when the owner talks about that. **Nothing of it is copied into this repository**, which is public.
- `docs/history.md`: the diary of every request and pass, for when the reason behind something matters.
- `README.md`: what the app does, for people.

## Rules that always hold

- **This repository is public.** Nothing about the owner's life goes in it; what concerns the other apps stays in their own, private repositories. Commits use the GitHub noreply address set in the repository's git config.
- **A forge** (owner, December 27, 2026): "for the whole app I just like the vibe of blacksmithing and forging. That can apply to names, animations, effects, whatever. Without being forced … it fits nicely with the idea of wanting the decks to be perfectly crafted, tempered and so on." So a name, a movement or an effect that is being made anyway leans that way when it fits by itself; a plain word that is clearer stays. Since December 28, 2026 the whole look is one: "present like throughout the entirety of the app".
- True black, black iron, and cyan for what is hot (`apps/magic/CLAUDE.md`, *Its look*); no dials, no lines round buttons; one centre line; simple screens with one main action (details in `shared/CLAUDE.md`).
- The owner's data comes first: the installed app keeps its data only at its address (database `sort-the-multiverse`, localStorage `stm.*`, manifest id `./?app=magic`, gist file `sort-the-multiverse-backup.txt`). Never suggest reinstalling it. Changing the shape of stored data needs a database version bump with a migration in `getDb()`; a new optional field needs none; a new collection must be listed in `shared/app.ts` or it is not backed up.
- Everything runs in the browser; there is no server, no account and no tracking. What is sent out is only what a search or a page needs, never anything about the owner.
- When something changes, the guide (`apps/magic/pages/HelpPage.tsx`), `README.md`, `apps/magic/CLAUDE.md` and, for a large update, `apps/magic/fresh.ts` (with a new `id`) change with it.
- Tests: `npm test` (`shared/tests`, `apps/magic/tests`). `npm run deploy` runs them first and publishes nothing when one fails. Something that can lose a decision or a card, or show what must not be shown, gets a test; none is ever loosened to get past it.
- Before publishing: `npm run build` (it typechecks), then look at the changed screens in Chromium at 360 and 390 px, empty and full, offline and with reduced motion. Say plainly that it was not tried on an iPhone.
- Keep these notes short: what holds now goes here or in the nested files, the story goes in `docs/history.md`.
