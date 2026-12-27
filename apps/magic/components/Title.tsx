import { useLayoutEffect, useRef, type ReactNode } from 'react';

/** The smallest a name is written before it goes on a second line, in rem. */
const LEAST = 1.8;

/** The name of what a page is about, as large as fits on one line: what stands under it stays where it is from one deck to the next. */
export function Title({ of, children }: { /** The name itself: measured again when it changes. */ of: string; children: ReactNode }) {
  const el = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    let alive = true;
    const fit = () => {
      const h = el.current;
      if (!h || !alive) return;
      h.style.fontSize = ''; h.style.whiteSpace = 'nowrap'; h.style.width = 'max-content';
      const need = h.offsetWidth + 1, room = h.parentElement!.clientWidth, full = parseFloat(getComputedStyle(h).fontSize), rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const size = Math.min(full, Math.floor((full * room * 10) / Math.max(1, need)) / 10);
      h.style.width = '';
      if (size >= LEAST * rem) h.style.fontSize = `${size}px`;
      else { h.style.fontSize = `${LEAST}rem`; h.style.whiteSpace = ''; }
    };
    fit();
    void document.fonts?.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => { alive = false; window.removeEventListener('resize', fit); };
  }, [of]);
  return <h1 ref={el}>{children}</h1>;
}
