import type { Fresh } from '../../shared/Fresh';

/** What the latest large update changed (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'forge-2026-12',
  line: 'Shelves, embers and tempering colors',
  items: [
    { ico: 'cards', title: 'Every card on a shelf', text: 'Your cards, a deck and what a search finds stand on stone shelves, the prices cut into them. A foil shines.', to: '/magic/collection' },
    { ico: 'anvil', title: 'Tempering colors', text: 'The rim of a project’s stone takes the color steel takes at each temper. While you swipe, its edge heats up toward the day’s hundred cards.', to: '/magic/projects' },
    { ico: 'play', title: 'The Proving Ground', text: 'Card sleeves for your decks, a way to take back your turn, and new pages before a game and for counting life.', to: '/magic/play' },
  ],
};
