import type { Fresh } from '../../shared/Fresh';

/** What the latest large update changed (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'stone-2026-12',
  line: 'Cut from one stone',
  items: [
    { ico: 'cards', title: 'Every printing, with its price', text: 'Press i on a card: under its rules stand all its printings, each with today’s market price. Tap one to take it in your hand.' },
    { ico: 'list', title: 'Your rounds in one stone', text: 'A project’s page shows every round as a ring, and its kept, maybe and cut cards under it. That is where the Kept tab went.', to: '/magic/projects' },
    { ico: 'check', title: 'Up to the hundredth card', text: 'A finished deck counts its basic lands too, shared out by what your cards cost. Change them as you like; they are in the export.' },
    { ico: 'play', title: 'Smoother swiping', text: 'Cards follow the finger with much less work for the phone, quick flicks always count, and a deck always stops in the middle of the table.' },
  ],
};
