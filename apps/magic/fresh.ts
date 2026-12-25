import type { Fresh } from '../../shared/Fresh';

/** What the latest large update added (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'craft-2026-12',
  items: [
    { ico: 'table', title: 'The engraved table', text: 'Your deck stands on it, and its hundred marks light up with the day’s decisions.', to: '/magic' },
    { ico: 'hand', title: 'Throw a card', text: 'Cards have weight now: a quick flick is enough to decide.', to: '/magic/projects' },
    { ico: 'cards', title: 'A sign for each type', text: 'The creatures, lands and all the others left to decide, each on its stone.', to: '/magic/projects' },
    { ico: 'crown', title: 'The game table', text: 'Tap the stone in the middle for the life total, how you sit and your deck.', to: '/magic/play' },
    { ico: 'book', title: 'Words by letter', text: 'Slide a finger along the stone rim to run through the letters.', to: '/magic/words' },
  ],
};
