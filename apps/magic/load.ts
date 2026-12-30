import { useCallback, useEffect, useState } from 'react';
import { onRenewed } from './news';

/** Something on its way: what came, what went wrong, and asking again. */
export function useLoad<T>(load: (force?: boolean) => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [go, setGo] = useState(0);
  useEffect(() => {
    let alive = true;
    setError(null);
    load().then((d) => alive && setData(d)).catch((e) => alive && setError(e?.message ?? 'Could not load'));
    const off = onRenewed(() => void load().then((d) => alive && setData(d)).catch(() => {}));
    return () => { alive = false; off(); };
  }, [load, go]);
  /** Asks again whatever is kept; what is on screen stays until the answer is there. */
  const again = useCallback(() => load(true).then(setData).catch(() => {}), [load]);
  return { data, error, again, retry: () => setGo((n) => n + 1) };
}
