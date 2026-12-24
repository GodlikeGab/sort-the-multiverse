/**
 * Sliding highlight (sixteenth pass, December 2026): when another tab, segment or list is chosen,
 * the lit capsule travels from the old one to the new one instead of jumping, as in native iPhone
 * controls. finish.css draws the capsule in the chosen control's ::before; this measures where the
 * previous one sat and animates the pseudo-element's edges from there. Nothing is added to the
 * page, and phones set to reduce motion simply get the jump.
 */
const GROUPS = '.seg, .section-tabs, .load-tabs, .tabs.lists, .list-tabs';
const isOn = (el: Element) => el.classList.contains('on') || el.classList.contains('active');

export function initGlide() {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const last = new WeakMap<Element, Element>();
  const look = (group: Element) => {
    const now = [...group.children].find(isOn);
    const was = last.get(group);
    if (now) last.set(group, now); else last.delete(group);
    if (!now || !was || was === now || !was.isConnected || calm.matches) return;
    const a = was.getBoundingClientRect();
    const b = now.getBoundingClientRect();
    if (!a.width || !b.width) return;
    try {
      now.animate([
        { left: `${a.left - b.left}px`, right: `${b.right - a.right}px`, top: `${a.top - b.top}px`, bottom: `${b.bottom - a.bottom}px` },
        { left: '0px', right: '0px', top: '0px', bottom: '0px' },
      ], { duration: 380, easing: 'cubic-bezier(0.3, 1.25, 0.4, 1)', pseudoElement: '::before' });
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
