import type { Fresh } from '../../shared/Fresh';

/** What the latest large update changed (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'review-2026-12',
  line: 'Red-hot rounds, and decks in every order',
  items: [
    { ico: 'anvil', title: 'Struck, hot, quenched', text: 'A round ends red-hot and cools while you look at it. The last card of a deck quenches it, whichever way you forge.', to: '/magic/projects' },
    { ico: 'chest', title: 'Decks in every order', text: 'A deck’s cards by type, price, mana value, color and more, as pictures or as a list, each with its price.', to: '/magic/collection' },
    { ico: 'play', title: 'Play, from the same stone', text: 'The deck you test, the game on hold and the winner stand on the stone table. Your games are counted on one too.', to: '/magic/play' },
  ],
};
