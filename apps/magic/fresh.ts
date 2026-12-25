import type { Fresh } from '../../shared/Fresh';

/** What the latest large update added (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: '2027-01',
  items: [
    { ico: 'crown', title: 'Life counter', text: 'The whole pod on one screen: life, commander damage, poison, dice, and a record of your games.', to: '/magic/play' },
    { ico: 'table', title: 'Playtest', text: 'With 20 cards kept, put a deck on the table: draw, play, tap, make tokens.', to: '/magic/play' },
    { ico: 'image', title: 'First look', text: 'Every card revealed for the next set, and which ones fit your commander.', to: '/magic/news' },
    { ico: 'search', title: 'Swipe by theme', text: 'Find a card now reads the words on them: “landfall”, then swipe just those.', to: '/magic/projects' },
    { ico: 'note', title: 'Notes', text: 'Tap a card and write why it matters. The note is there when the card comes back.', to: '/magic/projects' },
    { ico: 'book', title: 'Card words', text: 'Over 200 rules words in one plain sentence each, offline.', to: '/magic/words' },
  ],
};
