import { useCallback, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * What the page is about, in the header, once its own picture has scrolled away: the app's name
 * rolls out and this rolls in; a tap goes back to the top. In a sheet it takes the sheet's top line
 * instead. Put it inside the page's hero, as its last child: it watches the element it stands in.
 * One a page, one a sheet. `pic` is anything small (a picture, a mark); with `children` the whole
 * line is drawn by the page (a score). It is hidden by its opacity and kept from fingers and screen
 * readers by `inert`: WebKit does not always redraw what `visibility` brings back.
 */
export function Crown({ pic, name, note, children }: { pic?: ReactNode; name: string; note?: ReactNode; children?: ReactNode }) {
  const [slot, setSlot] = useState<Element | null>(null);
  const from = useRef<Element | null>(null);
  const line = useRef<HTMLButtonElement | null>(null);
  const shown = useRef(false);
  const watch = useCallback((el: HTMLElement | null) => {
    const hero = el?.parentElement;
    if (!hero) return;
    const sheet = hero.closest('.modal');
    const mark = sheet?.querySelector('.sheet-top') ?? document.documentElement;
    const bar = sheet ? 58 : document.querySelector('.top-bar')?.getBoundingClientRect().height ?? 56;
    from.current = sheet;
    setSlot(sheet?.querySelector('.sheet-bar') ?? document.getElementById('crown'));
    const io = new IntersectionObserver((seen) => {
      const e = seen[seen.length - 1];
      const top = e.rootBounds?.top ?? bar;
      shown.current = !e.isIntersecting && e.boundingClientRect.top < top && e.boundingClientRect.height > 0;
      mark.toggleAttribute('data-crown', shown.current);
      if (line.current) line.current.inert = !shown.current;
    }, { root: sheet, rootMargin: `-${Math.round(bar)}px 0px 0px 0px` });
    io.observe(hero);
    return () => { io.disconnect(); mark.removeAttribute('data-crown'); };
  }, []);
  return (
    <>
      <i hidden ref={watch} />
      {slot && createPortal(
        <button ref={(b) => { line.current = b; if (b) b.inert = !shown.current; }} type="button" className="crown" aria-label={`${name}. Back to the top`} onClick={() => (from.current ?? window).scrollTo({ top: 0, behavior: 'smooth' })}>
          {children ?? <>
            {pic && <span className="crown-pic" aria-hidden>{pic}</span>}
            <span className="crown-name">{name}</span>
            {note != null && <span className="crown-note">{note}</span>}
          </>}
        </button>, slot)}
    </>
  );
}
