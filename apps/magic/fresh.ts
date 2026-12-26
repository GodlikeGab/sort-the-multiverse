import type { Fresh } from '../../shared/Fresh';

/** What the latest large update changed (shared/Fresh.tsx). A new list needs a new `id`. */
export const magicFresh: Fresh = {
  id: 'core-2026-12',
  line: 'This app is simpler now',
  items: [
    { ico: 'cards', title: 'Kept has its own tab', text: 'What you kept, the maybes and the cuts, by card type, with the export to ManaBox.', to: '/magic/kept' },
    { ico: 'search', title: 'One search for a card', text: 'Type a name on that page: it finds the card in any list, even one you cut a round ago.', to: '/magic/kept' },
    { ico: 'list', title: 'A project on one page', text: 'Its round, new cards, earlier rounds and settings, one under the other.', to: '/magic/projects' },
    { ico: 'inbox', title: 'Set aside for now', text: 'The life counter, dice, playtest, card words, binder, face-off, posters and stories. What you saved in them is kept, and each can come back.' },
  ],
};
