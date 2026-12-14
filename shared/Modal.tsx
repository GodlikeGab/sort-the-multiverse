import { useEffect, type ReactNode } from 'react';

/** A sheet over the page (a bottom sheet on a phone); Escape or a tap outside closes it. */
export function Modal({ onClose, children, narrow }: { onClose: () => void; children: ReactNode; narrow?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className={`modal ${narrow ? 'narrow' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="btn ghost sm close" onClick={onClose} aria-label="Close">✕</button>
        {children}
      </div>
    </div>
  );
}
