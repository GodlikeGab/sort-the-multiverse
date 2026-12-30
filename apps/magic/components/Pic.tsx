import { useEffect, useState } from 'react';

/** The first of these pictures that comes, or null when none does; they are asked for again once the phone is online. `lost` goes on the `<img>` as its `onError`. */
export function useComing(...all: (string | null | undefined)[]): [src: string | null, lost: () => void] {
  const [gone, setGone] = useState<string[]>([]), src = all.find((u): u is string => !!u && !gone.includes(u)) ?? null;
  useEffect(() => {
    if (!gone.length) return;
    const again = () => setGone([]);
    window.addEventListener('online', again);
    return () => window.removeEventListener('online', again);
  }, [gone]);
  return [src, () => { if (src) setGone((g) => [...g, src]); }];
}

/** The picture of a card in a wall of them. One that does not come (no connection, and never seen before) leaves the card's name in its place. */
export function Pic({ src, name, alt = '' }: { src: string | null | undefined; name: string; alt?: string }) {
  const [here, lost] = useComing(src);
  return here ? <img src={here} alt={alt} loading="lazy" onError={lost} /> : <span className="plain-card">{name}</span>;
}
