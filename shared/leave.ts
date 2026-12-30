/**
 * What is left stays while the next comes up (December 28, 2026). Without it every change of page went dark for a
 * quarter to half a second, and a change inside one (another view, another day) left a hole: the old was gone at once,
 * the new one still coming. React has let go of its elements by then; they are put, as they were and where they stood,
 * into a layer that fades: a page behind the new one, sliding a little the other way; a part of a page in its own
 * place. Nothing in it can be pressed or read out. Not with reduced motion.
 */
const still = () => document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches;
const layerOf = (name: string) => { const l = document.createElement('div'); l.className = name; l.inert = true; l.setAttribute('aria-hidden', 'true'); return l; };
/** Put back, everything in it would come in once more: it has, long ago. */
const settle = (l: Element) => { for (const a of l.getAnimations({ subtree: true })) if (a.timeline === document.timeline) { try { a.finish(); } catch { /* one that never ends goes on */ } } };
function fade(l: HTMLElement, ms: number, to: string, end: () => void) {
  const a = l.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: to }], { duration: ms, easing: 'cubic-bezier(0.3, 0, 0.6, 1)', fill: 'forwards' });
  const done = () => { l.remove(); end(); };
  a.onfinish = done; a.oncancel = done;
  window.setTimeout(done, ms + 300); // whatever happens
}

export function initLeave() {
  const root = document.getElementById('root');
  if (!root) return;
  let y = 0, layer: HTMLElement | null = null;
  // How far the page was scrolled: the next one goes to its own top before anything is heard of the change.
  window.addEventListener('scroll', () => { y = window.scrollY; }, { passive: true });
  const leave = (page: HTMLElement) => {
    // A page that was still fetching what it shows is nothing to see off: the one before it goes on fading.
    if (page.querySelector(':scope > .spinner')) return;
    layer?.remove(); layer = null;
    const next = root.querySelector('.page');
    if (!next || still()) return;
    const l = layer = layerOf('leaving'), top = next.getBoundingClientRect().top + window.scrollY;
    l.style.paddingTop = `${top}px`;
    // What had gone under the header stays under it.
    if (y > 8) l.style.maskImage = l.style.webkitMaskImage = `linear-gradient(transparent ${top - 14}px, #000 ${top + 24}px)`;
    l.appendChild(page);
    document.body.insertBefore(l, root);
    l.scrollTop = y;
    y = window.scrollY;
    settle(l);
    const side = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--from')) || 0;
    fade(l, 340, `translateX(${-side * 0.6}px)`, () => { if (layer === l) layer = null; });
  };

  // Where each part of the page stands is read at the tap: once it has gone nobody can say.
  let stood: { page: HTMLElement; at: number; high: number; where: Map<Element, { r: DOMRect; inner?: number }>; own: [string, string][] } | null = null, part: HTMLElement | null = null;
  const topOf = (e: Element | null) => e?.getBoundingClientRect().top;
  document.addEventListener('click', (e) => {
    if ((e.target as Element | null)?.closest?.('[data-haptic]')) return;
    const page = root.querySelector<HTMLElement>('.page'), where = new Map<Element, { r: DOMRect; inner?: number }>();
    stood = null;
    if (!page || still()) return;
    const p = page.getBoundingClientRect();
    for (const c of page.children) {
      if (c.matches('.backdrop, .footer-bar, .toast, .spinner, .stands, .parting')) continue;
      const r = c.getBoundingClientRect();
      if (r.height > 20 && r.bottom > 0 && r.top < innerHeight) where.set(c, { r: new DOMRect(r.left - p.left, r.top - p.top, r.width, r.height), inner: c.firstElementChild ? topOf(c.firstElementChild)! - p.top : undefined });
    }
    // The colours too: what goes keeps those it had, not the next deck’s.
    stood = { page, at: performance.now(), high: page.offsetHeight, where, own: [...page.style].filter((n) => n.startsWith('--')).map((n) => [n, page.style.getPropertyValue(n)]) };
  }, true);
  const give = (gone: HTMLElement[]) => {
    const { page, high, where, own } = stood!, set: [HTMLElement, number, number][] = [];
    part?.remove();
    const l = part = layerOf('parting');
    for (const [n, v] of own) l.style.setProperty(n, v);
    for (const g of gone) {
      const { r, inner } = where.get(g)!, c = g.isConnected ? (g.cloneNode(true) as HTMLElement) : g; // only hidden: a copy goes
      where.delete(g);
      c.hidden = false;
      Object.assign(c.style, { position: 'absolute', margin: '0', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px` });
      l.appendChild(c);
      if (inner !== undefined) set.push([c, r.top, inner]);
    }
    page.setAttribute('data-turned', ''); // what takes its place comes at once: only a whole page comes part after part (ui.css)
    // Shorter for a moment, the page would jump under a finger that had scrolled down.
    page.style.minHeight = `${high}px`;
    page.appendChild(l);
    settle(l);
    // Out of the flow, the margin of a part's first line no longer falls outside it: that much higher, it stands where it stood.
    const from = topOf(page)!;
    for (const [c, top, inner] of set) { const off = topOf(c.firstElementChild)! - from - inner; if (Math.abs(off) > 0.5) c.style.top = `${top - off}px`; }
    let left = 25;
    const free = () => { if (part && part !== l) return; if (left-- && page.querySelector('.wait')) window.setTimeout(free, 100); else page.style.minHeight = ''; };
    fade(l, 240, 'none', () => { if (part === l) part = null; free(); });
  };

  new MutationObserver((rs) => {
    try {
      const gone: HTMLElement[] = [];
      for (const r of rs) {
        if (stood && r.target === stood.page && r.type === 'childList') for (const n of r.removedNodes) if (n instanceof HTMLElement && !n.isConnected && stood.where.has(n)) gone.push(n);
        if (stood && r.type === 'attributes' && (r.target as HTMLElement).hidden && r.target.parentNode === stood.page && stood.where.has(r.target as Element)) gone.push(r.target as HTMLElement);
        for (const n of r.removedNodes) if (n instanceof HTMLElement && n.matches('.page:not([aria-busy])') && !n.isConnected) leave(n);
      }
      if (gone.length && stood!.page.isConnected && performance.now() - stood!.at < 700) give(gone);
    } catch { layer?.remove(); part?.remove(); layer = part = null; }
  }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
}
