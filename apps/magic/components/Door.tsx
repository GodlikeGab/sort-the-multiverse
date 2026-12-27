import { lsKey } from '../../../shared/app';

/** Where the page beside this app is, on a phone that has opened it with its code (it writes `stm.door` itself); null on every other. `deck` is a finished one to play there: `p` and a project's number, or `d` and a deck's id. */
export function doorTo(deck: string): string | null {
  try {
    const { href } = JSON.parse(localStorage.getItem(lsKey('door')) ?? '{}') as { href?: unknown };
    return typeof href === 'string' && /^\.\/[a-z]+\/$/.test(href) ? `${href}?own=${encodeURIComponent(deck)}` : null;
  } catch { return null; }
}
