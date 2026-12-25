import { Drawn } from '../../../shared/drawn';

const files = import.meta.glob<string>('../clay/*.webp', { eager: true, query: '?url&no-inline', import: 'default' });
/** The sign of a kind of card, sculpted from its drawing (drawn/signs.ts). */
export const Emblem = ({ type }: { type: string }) => <Drawn of={files[`../clay/${type}.webp`] ?? files['../clay/Other.webp']} />;
