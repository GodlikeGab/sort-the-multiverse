import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { lsKey } from './app';
import { Modal, useSheetClose } from './Modal';
import { say, whenQuiet } from './say';

/**
 * What is new (December 2026): each app's fresh.ts lists what its latest large update changed, with a
 * way straight to it where there is one. After that update the app says so once or twice in a line
 * above the dock; the list stays at the top of the guide.
 */
export interface Fresh { id: string; /** The line above the dock. */ line: string; items: { ico: string; title: string; text: string; to?: string }[] }
const KEY = lsKey('fresh');
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') as { id: string; n: number } | null; } catch { return null; } };
const write = (v: { id: string; n: number }) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } };

let show: (() => void) | null = null;
let known = false;
/** For the guide: whether there is a list (AppFrame says so before any page draws), and opening it. */
export const knowFresh = (yes: boolean) => { known = yes; };
export const hasFresh = () => known;
export const openFresh = () => show?.();

const Row = ({ x, i, onGo }: { x: Fresh['items'][number]; i: number; onGo: (to: string) => void }) => {
  const close = useSheetClose(), style = { animationDelay: `${i * 40}ms` };
  const inside = <><span className="quick-ico"><span className="ink" data-ico={x.ico} aria-hidden /></span><span><strong>{x.title}</strong><span className="small muted">{x.text}</span></span></>;
  return x.to ? <button type="button" className="fresh-row" style={style} onClick={() => { onGo(x.to!); close(); }}>{inside}</button> : <div className="fresh-row" style={style}>{inside}</div>;
};

export function FreshHost({ fresh }: { fresh: Fresh }) {
  const navigate = useNavigate();
  const next = useRef<string | null>(null); // where a tapped row leads, once the sheet has gone
  const [open, setOpen] = useState(false);
  useEffect(() => {
    show = () => { write({ id: fresh.id, n: 9 }); setOpen(true); };
    const seen = read();
    // A brand-new install has nothing "new" to be told; the guide covers it.
    const used = localStorage.getItem(lsKey('lastLocal')) != null;
    if (!used && !seen) { write({ id: fresh.id, n: 9 }); return () => { show = null; }; }
    const n = seen?.id === fresh.id ? seen.n : 0;
    if (n >= 2) return () => { show = null; };
    const t = window.setTimeout(() => whenQuiet(() => {
      if (!show || document.querySelector('.backdrop, .swipe-page, .footer-bar')) return;
      write({ id: fresh.id, n: n + 1 });
      say(fresh.line, () => show?.(), { label: 'What’s new', ms: 11_000 });
    }), 2600);
    return () => { window.clearTimeout(t); show = null; };
  }, [fresh]);
  if (!open) return null;
  return (
    <Modal onClose={() => { setOpen(false); if (next.current) navigate(next.current); next.current = null; }} narrow>
      <div className="fresh">
        <h2>What’s new</h2>
        {fresh.items.map((x, i) => <Row key={x.title} x={x} i={i} onGo={(to) => { next.current = to; }} />)}
      </div>
    </Modal>
  );
}
