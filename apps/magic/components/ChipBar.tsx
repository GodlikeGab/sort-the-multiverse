import { useEffect, useRef, type ReactNode } from 'react';

/** A row of chips that scrolls sideways. The chosen one (`at`) is brought to the middle: at once when the page opens, gliding after a tap. */
export function ChipBar({ label, at, children }: { label: string; at: string | null; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null), seen = useRef(false);
  useEffect(() => {
    const el = row.current, on = el?.querySelector<HTMLElement>('.on');
    if (el && on) {
      const to = on.offsetLeft - el.offsetLeft + on.offsetWidth / 2 - el.clientWidth / 2;
      el.scrollTo({ left: to, behavior: seen.current && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
    }
    seen.current = true;
  }, [at]);
  return <div ref={row} className="type-bar" role="group" aria-label={label}>{children}</div>;
}
