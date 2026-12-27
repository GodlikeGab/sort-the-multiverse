import type { Fresh } from '../../shared/Fresh';

/** What the latest large update changed (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'tempers-2026-12',
  line: 'Rounds are tempers now, Play is the Proving Ground',
  items: [
    { ico: 'anvil', title: 'Rounds are tempers', text: 'One ends red-hot and cools while you look at it. The last card of a deck quenches it, whichever way you forge.', to: '/magic/projects' },
    { ico: 'cards', title: 'Decks in every order', text: 'A deck’s cards by type, price, mana value, color and more, as pictures or as a list, each with its price.', to: '/magic/collection' },
    { ico: 'play', title: 'The Proving Ground', text: 'Play has a new name, and News is Sparks. The game on hold and the winner stand on the stone table now, and your wins light its marks.', to: '/magic/play' },
  ],
};
