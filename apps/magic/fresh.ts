import type { Fresh } from '../../shared/Fresh';

/** What the latest large update changed (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'places-2026-12',
  line: 'Five places at the bottom',
  items: [
    { ico: 'cards', title: 'Forge, Collection, Search, Play, News', text: 'Your projects and decks are in the Forge now. Collection and Search are still empty. Tap the app’s name at the top to go home.', to: '/magic/projects' },
    { ico: 'cards', title: 'Decks of your own', text: 'Beside your projects: take an official precon, paste a list from ManaBox or anywhere else, or put a deck together card by card.', to: '/magic/projects/decks' },
    { ico: 'hills', title: 'Basic lands while you sort', text: 'Tap the hills beside Undo. Plan 30 lands and 69 cards are left to keep; take a land away and there is room for one card more.' },
    { ico: 'check', title: 'Every page fits the screen', text: 'Nothing lies under the strip at the bottom any more, and a page that slipped a little goes back by itself.' },
  ],
};
