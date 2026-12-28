import type { Fresh } from '../../shared/Fresh';

/** What the latest large update changed (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'forged-2026-12',
  line: 'One forge, from the first page to the last',
  items: [
    { ico: 'anvil', title: 'The mold', text: 'Every deck stands on black iron. Metal fills one channel for each temper, and the whole mold once the deck is done.', to: '/magic/projects' },
    { ico: 'chest', title: 'Forged, not drawn', text: 'Every button, field, sign and card back is a real piece of iron now, beaten blow by blow in 3D and lit from one side. No two buttons beside each other are alike.', to: '/magic/collection' },
    { ico: 'cards', title: 'Flames in your colors', text: 'Behind each deck burns a fire in the colors of its commander, worked out like real gas. On Home it rises as the day’s hundred cards come nearer.', to: '/magic' },
    { ico: 'swords', title: 'The Proving Ground', text: 'The game table is one block with both boards sunk into it. Sleeves, dice, the life counter and every sound at the table come from the same forge.', to: '/magic/play' },
    { ico: 'play', title: 'The hammer', text: 'Keep rings on the anvil, Maybe is a light tap, Cut the heavy blow, each with its own sparks. Sounds can be turned off under Backup.', to: '/data' },
  ],
};
