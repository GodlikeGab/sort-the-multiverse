import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import type { BanState } from './news';
import type { Held } from './store';

/** The ban list against your decks: the cards you keep that are banned, each with a way out. */
export function useBanned(bans: BanState | null) {
  const [held, setHeld] = useState<Held[] | null>(null);
  const look = useCallback(() => { if (bans) api.keptAmong(bans.names).then(setHeld).catch(() => {}); }, [bans]);
  useEffect(look, [look]);
  return { held, look };
}
