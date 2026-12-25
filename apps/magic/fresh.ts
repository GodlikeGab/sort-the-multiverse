import type { Fresh } from '../../shared/Fresh';

/** What the latest large update added (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'solid-2026-12',
  items: [
    { ico: 'cards', title: 'Your deck, solid', text: 'It stands on the table as thick as the cards you kept. Turn it with a finger.', to: '/magic' },
    { ico: 'refresh', title: 'Cards in your hand', text: 'Open a card and turn it over. Double-faced ones show their real other side.', to: '/magic/projects' },
    { ico: 'dice', title: 'Dice that roll', text: 'Throw a d20, a d6 or a coin: they tumble over the table and settle on their number.', to: '/magic/play' },
    { ico: 'binder', title: 'A real binder', text: 'Kept cards nine to a page, and the pages turn about their rings.', to: '/magic/projects' },
    { ico: 'table', title: 'Signs with a body', text: 'Each card type has a sculpted sign now, and a set’s own sign stands in metal.', to: '/magic/news' },
  ],
};
