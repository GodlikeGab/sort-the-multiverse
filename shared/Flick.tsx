import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Large cards flicked sideways, one at a time, with dots to jump. A new `deal` starts from the first. */
export function Flick({ children, deal, label }: { children: ReactNode[]; deal?: unknown; label: string }) {
  const row = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const n = children.length;
  useEffect(() => { row.current?.scrollTo({ left: 0 }); setAt(0); }, [deal]);
  const step = () => { const k = row.current?.children; return k && k.length > 1 ? (k[1] as HTMLElement).offsetLeft - (k[0] as HTMLElement).offsetLeft : 1; };
  return (
    <>
      <div className="flick" ref={row} role="group" aria-label={label} onScroll={(e) => setAt(Math.max(0, Math.min(n - 1, Math.round(e.currentTarget.scrollLeft / step()))))}>{children}</div>
      {n > 1 && (
        <div className="flick-dots">
          {children.map((_, i) => <button key={i} type="button" className={i === at ? 'on' : ''} aria-label={`${label} ${i + 1} of ${n}`} onClick={() => row.current?.scrollTo({ left: i * step(), behavior: 'smooth' })}><i /></button>)}
        </div>
      )}
    </>
  );
}
