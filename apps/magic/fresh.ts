import type { Fresh } from '../../shared/Fresh';

/** What the latest large update changed (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'iron-2026-12',
  line: 'Black iron, cyan fire, the sound of the hammer',
  items: [
    { ico: 'anvil', title: 'The mold', text: 'Every deck stands on black iron. Metal fills one channel for each temper, and the whole mold once the deck is done.', to: '/magic/projects' },
    { ico: 'cards', title: 'Flames in your colors', text: 'Behind each deck burn the colors of its commander. On Home they rise as the day’s hundred cards come nearer.', to: '/magic' },
    { ico: 'play', title: 'The hammer', text: 'Keep rings on the anvil, Maybe is a light tap, Cut the heavy blow, each with its own sparks. Sounds can be turned off under Backup.', to: '/data' },
  ],
};
