/**
 * Pictures that travel (December 2026): tap a cover, a card or a face, and that same picture flies
 * from where it was into the sheet or page it opens. A control's picture is noted when it is
 * tapped; when an element marked data-fly that shows the same picture appears within a second (one that
 * was there already is the page the tap leaves), a copy glides between the two places. Nothing in React's own elements is moved, only hidden for
 * the length of the flight. Skipped with reduced motion.
 */
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The same picture at another size has almost the same address: compare what is left without the size. */
function same(a: string, b: string) {
  const key = (u: string) => {
    const q = /[?&]img=([^&]+)/.exec(u); // ESPN's resizer names the picture in its query
    return decodeURIComponent(q ? q[1] : u.split('?')[0]).toLowerCase()
      .replace(/\/(small|normal|large|png|art_crop|border_crop)\//, '/').replace(/\/\d+px-/, '/').replace(/\.(jpg|jpeg|png|webp)$/, '').replace(/(drawings\/.+)-\d$/, '$1'); // an exercise's two positions
  };
  return key(a) === key(b);
}

export function initFly() {
  let from: { src: string; rect: DOMRect; radius: string; at: number } | null = null;
  const shown = (el: Element) => (el instanceof HTMLImageElement ? el : el.querySelector('img'))?.src;
  let there = new Map<Element, string | undefined>();
  document.addEventListener('click', (e) => {
    const t = e.target as Element | null;
    if (t?.closest?.('[data-haptic]')) return; // on an iPhone the haptic tick is a click of its own, a moment after the real one
    from = null;
    const ctl = t?.closest?.('button, a, [role="button"]');
    if (!ctl || still()) return;
    // The picture under the finger, else the largest one in the control.
    const pics = [...ctl.querySelectorAll('img')].filter((i) => i.complete && i.naturalWidth > 0 && !i.hasAttribute('data-broken') && getComputedStyle(i).opacity !== '0');
    const area = (i: Element) => { const r = i.getBoundingClientRect(); return r.width * r.height; };
    const img = (t instanceof HTMLImageElement && pics.includes(t) ? t : pics.sort((a, b) => area(b) - area(a))[0]) as HTMLImageElement | undefined;
    if (!img) return;
    const rect = img.getBoundingClientRect();
    if (rect.width < 24 || rect.bottom < 0 || rect.top > innerHeight) return;
    from = { src: img.currentSrc || img.src, rect, radius: getComputedStyle(img).borderRadius, at: performance.now() };
    there = new Map([...document.querySelectorAll('[data-fly]')].map((el) => [el, shown(el)]));
  }, true);

  const look = () => {
    if (!from) return;
    if (performance.now() - from.at > 1000) { from = null; return; }
    const src = from.src;
    const to = [...document.querySelectorAll<HTMLElement>('[data-fly]')].find((el) => {
      const img = el instanceof HTMLImageElement ? el : el.querySelector('img');
      return img && !(there.has(el) && there.get(el) === shown(el)) && !el.closest('[data-closing]') && same(img.currentSrc || img.src, src);
    });
    if (!to) return;
    const go = from;
    from = null;
    fly(go, to);
  };
  new MutationObserver(look).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
}

function fly(from: { src: string; rect: DOMRect; radius: string }, to: HTMLElement) {
  // Where it will rest: measured with the sheet's own entrance switched off for an instant.
  const sheet = to.closest<HTMLElement>('.modal');
  if (sheet) sheet.style.animation = 'none';
  const parts: HTMLElement[] = [];
  for (let p: HTMLElement | null = to; p && p !== sheet && p !== document.body; p = p.parentElement) if (getComputedStyle(p).animationName !== 'none') { parts.push(p); p.style.animation = 'none'; }
  const r = to.getBoundingClientRect();
  if (sheet) sheet.style.animation = '';
  parts.forEach((p) => { p.style.animation = ''; });
  if (r.width < 24 || r.bottom < 0 || r.top > innerHeight) return;
  // Already where it should be (a page that kept its picture in place): nothing to show.
  if (Math.abs(r.left - from.rect.left) < 6 && Math.abs(r.top - from.rect.top) < 6 && Math.abs(r.width - from.rect.width) < 6) return;
  const copy = document.createElement('img');
  copy.src = from.src;
  copy.alt = '';
  copy.className = 'flying';
  copy.setAttribute('data-seen', '');
  copy.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(to).borderRadius}`;
  // Fitted as it will be at rest; a line drawing has no box to cast a shadow.
  const rest = getComputedStyle(to instanceof HTMLImageElement ? to : to.querySelector('img') ?? to);
  copy.style.objectFit = rest.objectFit === 'fill' ? 'cover' : rest.objectFit;
  if (rest.objectFit === 'contain') copy.style.boxShadow = 'none';
  document.body.appendChild(copy);
  to.setAttribute('data-flying', '');
  const kx = from.rect.width / r.width, ky = from.rect.height / r.height;
  const a = copy.animate([
    { transform: `translate(${from.rect.left - r.left}px, ${from.rect.top - r.top}px) scale(${kx}, ${ky})`, borderRadius: from.radius },
    { transform: 'none' },
  ], { duration: 430, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' });
  const end = () => { to.removeAttribute('data-flying'); window.setTimeout(() => copy.remove(), 60); };
  a.onfinish = end;
  a.oncancel = end;
  window.setTimeout(end, 700); // whatever happens, the real picture shows again
}
