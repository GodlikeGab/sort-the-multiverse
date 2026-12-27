import type { Fresh } from '../../shared/Fresh';

/** What the latest large update changed (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'forge-2026-12',
  line: 'Four ways to forge a deck',
  items: [
    { ico: 'blueprint', title: 'Blueprint', text: 'Your commander’s EDHREC page to pick from, with how many decks play each card, its synergy and its lift.', to: '/magic/new' },
    { ico: 'anvil', title: 'Anvil', text: 'Type the cards in yourself, one name after the other.', to: '/magic/new' },
    { ico: 'bulb', title: 'Apprentice', text: 'Say what the deck should be about, such as mini-games. It finds the cards, and can finish the deck for you.', to: '/magic/new' },
    { ico: 'cards', title: 'The collection', text: 'What you own, with what it is worth. A deck you finish joins it by itself.', to: '/magic/collection?of=decks' },
  ],
};
