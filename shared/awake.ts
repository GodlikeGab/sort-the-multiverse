import { useEffect } from 'react';

/**
 * Keeps the screen on while `on` is true (a workout, a recipe being cooked, a game of Commander). The phone lets go of
 * the lock whenever the app leaves the front, so it is asked for again on return. Phones without
 * Wake Lock simply dim as usual.
 */
export function useAwake(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let lock: { release: () => Promise<void> } | null = null;
    let over = false;
    const ask = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const l = await (navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen');
        if (over) void l?.release().catch(() => {}); else lock = l ?? null;
      } catch { /* refused: low battery, or not supported */ }
    };
    void ask();
    document.addEventListener('visibilitychange', ask);
    return () => { over = true; document.removeEventListener('visibilitychange', ask); void lock?.release().catch(() => {}); };
  }, [on]);
}
