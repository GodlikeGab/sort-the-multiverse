import type { Fresh } from '../../shared/Fresh';

/** What the latest large update changed (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'search-2026-12',
  line: 'Search all of Magic, and four ways to forge',
  items: [
    { ico: 'search', title: 'Search', text: 'Everything Scryfall can be asked, made for your phone. Type a name, a type, a set or an artist.', to: '/magic/search' },
    { ico: 'blueprint', title: 'Blueprint', text: 'Your commander’s EDHREC page to pick from, with how many decks play each card, its synergy and its lift.', to: '/magic/new' },
    { ico: 'anvil', title: 'Anvil', text: 'Type the cards in yourself, one name after the other.', to: '/magic/new' },
    { ico: 'bulb', title: 'Apprentice', text: 'Say what the deck should be about, such as mini-games. It finds the cards, and can finish the deck for you.', to: '/magic/new' },
  ],
};
