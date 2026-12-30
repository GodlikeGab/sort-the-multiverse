/**
 * Sliding highlight (December 2026): when another tab, segment or list is chosen,
 * the glass lens travels from the old one to the new one instead of jumping, as in native iPhone
 * controls. ui.css draws the lens in the chosen control's ::before; this measures where the
 * previous one sat and animates the pseudo-element's edges from there to where they rest (a lens
 * fills its control, the light of a dock only stands in its middle). Nothing is added to the
 * page, and phones set to reduce motion simply get the jump.
 */
const GROUPS = '.seg, .dock-row, .pick-tiles, .load-tabs, .tabs.lists';
const isOn = (el: Element) => el.classList.contains('on') || el.classList.contains('active');

export function initGlide() {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const last = new WeakMap<Element, Element>(), sliding = new WeakMap<Element, Animation>();
  const look = (group: Element) => {
    const now = [...group.children].find(isOn);
    const was = last.get(group);
    if (now) last.set(group, now); else last.delete(group);
    if (!now || !was || was === now || !was.isConnected || calm.matches) return;
    const a = was.getBoundingClientRect();
    const b = now.getBoundingClientRect();
    if (!a.width || !b.width) return;
    try {
      sliding.get(now)?.cancel(); // measured where it rests, not on its way there
      const rest = getComputedStyle(now, '::before'), at = (l: number, r: number, t: number, u: number) => ({
        left: `${l + (parseFloat(rest.left) || 0)}px`, right: `${r + (parseFloat(rest.right) || 0)}px`, top: `${t + (parseFloat(rest.top) || 0)}px`, bottom: `${u + (parseFloat(rest.bottom) || 0)}px`,
      });
      sliding.set(now, now.animate([at(a.left - b.left, b.right - a.right, a.top - b.top, b.bottom - a.bottom), at(0, 0, 0, 0)], { duration: 420, easing: 'cubic-bezier(0.3, 1.18, 0.4, 1)', pseudoElement: '::before' }));
    } catch { /* an older browser: the highlight just jumps */ }
  };
  const all = (root: ParentNode) => root.querySelectorAll(GROUPS).forEach((g) => { if (!last.has(g)) look(g); });
  new MutationObserver((records) => {
    const groups = new Set<Element>();
    let fresh = false;
    for (const r of records) {
      if (r.type === 'childList') { if (r.addedNodes.length) fresh = true; continue; }
      const g = (r.target as Element).parentElement;
      if (g?.matches(GROUPS)) groups.add(g);
    }
    groups.forEach(look);
    if (fresh) all(document);
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  all(document);
}
