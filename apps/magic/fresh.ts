import type { Fresh } from '../../shared/Fresh';

/** What the latest large update changed (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'collection-2026-12',
  line: 'Your collection is open',
  items: [
    { ico: 'cards', title: 'The collection', text: 'Your cards, decks, precons and other formats, each with what it is worth. Your decks moved here from the Forge, and a finished project joins them by itself.', to: '/magic/collection?of=decks' },
    { ico: 'list', title: 'Bring your cards along', text: 'The file ManaBox or another app exports, or a pasted list, becomes your cards at once.', to: '/magic/collection/bring' },
    { ico: 'check', title: 'Canadian dollars', text: 'Every price is turned over at the Bank of Canada’s rate of the day.' },
  ],
};
