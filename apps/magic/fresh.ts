import type { Fresh } from '../../shared/Fresh';

/** What the latest large update changed (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'timeline-2026-12',
  line: 'A timeline, Search, and four ways to forge',
  items: [
    { ico: 'calendar', title: 'The timeline', text: 'Every set and Secret Lair sale of the year on its day, with question marks for what is still to come. A tap shows the cards.', to: '/magic/news' },
    { ico: 'search', title: 'Search', text: 'Everything Scryfall can be asked, made for your phone. Type a name, a type, a set or an artist.', to: '/magic/search' },
    { ico: 'anvil', title: 'Four ways to forge', text: 'Swipe every card, pick from your commander’s EDHREC page, type the cards in, or start from an idea such as mini-games.', to: '/magic/new' },
  ],
};
