import type { Project } from './api';

/**
 * How far a project has been poured: a channel for each temper, the first outside, full once that temper is
 * done, and the one it is at as far as it has come. The finished deck fills the whole mold.
 */
export function pourOf(p: Project): number[] {
  const s = p.state;
  if (!s) return p.status === 'loading' && p.load.total ? [0.02] : [];
  if (s.complete && !s.remaining) return [1, 1, 1, 1];
  const at = Math.min(3, s.round - 1);
  return Array.from({ length: at + 1 }, (_, i) => (i < at ? 1 : s.reviewed / Math.max(1, s.total)));
}
/** Something counted to a hundred, poured into one channel after the other. */
export const inFour = (n: number | null | undefined) => Array.from({ length: 4 }, (_, i) => Math.max(0, Math.min(1, (n ?? 0) / 25 - i)));
