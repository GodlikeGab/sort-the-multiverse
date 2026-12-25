## How to work on this repo (owner instruction, December 2026)

This repository is **Sort the Multiverse** (the Magic app) only. Make every change the owner asks for directly on `main`: no new branches, no asking which branch to use. When a change is done and tested, commit it, push `main` and publish it (`npm run deploy`) right away, without asking first.

**Each app is its own repository (owner request, December 2026).** The owner wanted every app to be a separate project they pick when starting a chat, so the other four moved out: `GodlikeGab/games`, `GodlikeGab/sports`, `GodlikeGab/health` and `GodlikeGab/organization` (private), each with its own `CLAUDE.md` and a copy of this file as `docs/combined-repo-notes.md`. They were copied from commit 9dd4e45; their history before that stays here. `shared/` was copied into each, so a change to shared code here no longer reaches them (and theirs not this one): when the owner asks for something "in every app", each repository needs it. The `app/*` branches (labels that picked an app when all five lived here) are no longer used.

**Publishing.** Every app is still served from this repository's `gh-pages` branch at the same address as before, so the installed apps and their data on the phone are unchanged: Sort the Multiverse at the root, the others in `games/`, `sports/`, `health/`, `organization/`, each published from its own repository into its own folder. `scripts/deploy.mjs` here replaces everything on the branch except those four folders, and never force-pushes (`node scripts/deploy.mjs --dry-run` shows the change without pushing). The service worker at the root still skips those folders (`SUBAPPS` in `vite.config.ts`); keep that. Never move an app's address, manifest id, database or backup names: the installed app and its data are tied to them.

**Organization taken off the site (owner request, December 2026: "we'll focus on the interests for now").** The `organization/` folder was removed from `gh-pages`; the code stays in `GodlikeGab/organization`, and running its `npm run deploy` puts it back at the same address. `OTHER_APPS` in `scripts/deploy.mjs` and `SUBAPPS` in `vite.config.ts` still list it on purpose, so that folder stays reserved.

## What is where

- `apps/magic/`: the app. **Read `apps/magic/CLAUDE.md` before changing a page**: how each part works now, and the owner's decisions about it (nothing may sway a keep or cut decision).
- `shared/`: what the four apps have in common. **Read `shared/CLAUDE.md` before changing the look, a sheet, storage or anything there**: the building blocks, the rules of the look, the traps. Its files are the same in the four repositories, so a change there belongs in all four.
- `icons/magic/`: icons and logo (`node scripts/icons.mjs` draws them from `shared/logos.tsx`). `vite.config.ts`: the build, the manifest, the service worker. `scripts/deploy.mjs`: publishing.
- `docs/history.md`: the diary of every request and pass, for when the reason behind something matters.
- `README.md`: what the app does, for people.

## Rules that always hold

- **This repository is public.** Nothing about the owner's life goes in it; what concerns the other apps stays in their own, private repositories. Commits use the GitHub noreply address set in the repository's git config.
- True black, cyan and neon; one centre line; simple screens with one main action (details in `shared/CLAUDE.md`).
- The owner's data comes first: the installed app keeps its data only at its address (database `sort-the-multiverse`, localStorage `stm.*`, manifest id `./?app=magic`, gist file `sort-the-multiverse-backup.txt`). Never suggest reinstalling it. Changing the shape of stored data needs a database version bump with a migration in `getDb()`; a new optional field needs none; a new collection must be listed in `shared/app.ts` or it is not backed up.
- Everything runs in the browser; there is no server, no account and no tracking. What is sent out is only what a search or a page needs, never anything about the owner.
- When something changes, the guide (`apps/magic/pages/HelpPage.tsx`), `README.md`, `apps/magic/CLAUDE.md` and, for a large update, `apps/magic/fresh.ts` (with a new `id`) change with it.
- Before publishing: `npm run build` (it typechecks), then look at the changed screens in Chromium at 360 and 390 px, empty and full, offline and with reduced motion. Say plainly that it was not tried on an iPhone.
- Keep these notes short: what holds now goes here or in the nested files, the story goes in `docs/history.md`.
