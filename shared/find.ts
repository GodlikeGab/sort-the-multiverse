/**
 * Finding a name the way a person types it. For matching only: names are always shown exactly as
 * they are stored.
 */

/** Lower-case, without accents and with plain quotes (a phone types ’ “ ”). */
export const bare = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').toLowerCase();
const line = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** An apostrophe may be left out ("urzas" finds Urza’s), and so may the stops between initials ("rms" finds R.M.S. Titanic, and so does "r m s"). */
const spoken = (s: string) => { const t = bare(s).replace(/'/g, ''); return t.includes('.') ? `${line(t.replace(/\./g, ''))} ${line(t)}` : line(t); };
/** Is every word typed in a name? A short one has to start a word ("run" is not in "crunches"). For a long list; `matches` for one name. */
export const matcher = (q: string) => {
  const want = line(bare(q).replace(/['.]/g, '')).split(' ').filter(Boolean).map((w) => (w.length < 4 ? ` ${w}` : w));
  return (name: string) => want.length > 0 && ((n) => want.every((w) => n.includes(w)))(` ${spoken(name)}`);
};
export const matches = (name: string, q: string) => matcher(q)(name);
