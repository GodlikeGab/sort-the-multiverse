import type { Fresh } from '../../shared/Fresh';

/** What the latest large update changed (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'decks-2026-12',
  line: 'Your own decks',
  items: [
    { ico: 'cards', title: 'Decks of your own', text: 'Beside your projects: take an official precon, paste a list from ManaBox or anywhere else, or put a deck together card by card.', to: '/magic/projects/decks' },
    { ico: 'hills', title: 'Basic lands while you sort', text: 'Tap the hills beside Undo. Plan 30 lands and 69 cards are left to keep; take a land away and there is room for one card more.' },
    { ico: 'check', title: 'Every page fits the screen', text: 'Nothing lies under the strip at the bottom any more, and a page that slipped a little goes back by itself.' },
  ],
};
