import type { Fresh } from '../../shared/Fresh';

/** What the latest large update added (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'redesign-2026-12',
  items: [
    { ico: 'sparkle', title: 'A new look', text: 'Every screen is redrawn around the card, in the light of your commander.', to: '/magic' },
    { ico: 'cards', title: 'Your projects on a shelf', text: 'Flick through the decks. The first one has the daily goal: Order says which.', to: '/magic/projects' },
    { ico: 'target', title: 'While you swipe', text: 'What is left of each type, about how long it takes, and today’s count in a ring.', to: '/magic/projects' },
    { ico: 'hand', title: 'Kept cards, side by side', text: 'In a project, tap one to read it, write a note or move it.', to: '/magic/projects' },
    { ico: 'table', title: 'The table', text: 'The playtest has a real table now, and the life counter shows the pod as it sits.', to: '/magic/play' },
  ],
};
