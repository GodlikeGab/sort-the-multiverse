/**
 * Small helpers that watch the page: the icon shapes as CSS variables, rows of chips that scroll
 * sideways (they fade where there is more, and the chosen one stands in the middle), and pictures
 * that are still on their way. An icon is always named where it is used: `data-ico="play"` on a
 * button, or `<i className="ink" data-ico="search" aria-hidden />` in a line; ui.css draws it as a
 * mask in the element's own colour. A name that is not in PATHS shows nothing.
 */
export const PATHS: Record<string, string> = {
  dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  shoe: '<path d="M3.5 16.5c0-3.2.9-7.2 2-9.5l3.2 1.1c.2 1.9 1.9 3 4 3 3 0 6.3 2 7.3 5.4z"/><path d="M3.5 19h17"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  flame: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1.2-3.6 2.4-4.6.2 1.6 1 2.6 2.1 2.9C11 9 11 6 12 3z"/>',
  list: '<path d="M9 7h11M9 12h11M9 17h11"/><path d="M4 7l1 1 2-2M4 12l1 1 2-2M4 17l1 1 2-2"/>',
  basket: '<path d="M4 10h16l-1.6 8.2a2 2 0 0 1-2 1.8H7.6a2 2 0 0 1-2-1.8z"/><path d="M8 10l3-6M16 10l-3-6M9.5 14v3M14.5 14v3"/>',
  bulb: '<path d="M9 17h6M10 20h4M12 3.5a5.5 5.5 0 0 0-3.2 10c.7.5 1.2 1.3 1.2 2.1V17h4v-1.4c0-.8.5-1.6 1.2-2.1A5.5 5.5 0 0 0 12 3.5z"/>',
  cart: '<path d="M3.5 4.5h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h7.6a1.5 1.5 0 0 0 1.5-1.1L20 8H6.4"/><circle cx="9.5" cy="19.5" r="1.2"/><circle cx="17" cy="19.5" r="1.2"/>',
  heart: '<path d="M12 19.5s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10z"/>',
  news: '<path d="M5 5.5h11v13.5H6.5A1.5 1.5 0 0 1 5 17.5z"/><path d="M16 9h3v8.5a1.5 1.5 0 0 1-3 0M8 9h5M8 12h5M8 15h3"/>',
  shield: '<path d="M12 3.5l7 2.6v5.4c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6.1z"/>',
  shieldcheck: '<path d="M12 3.5l7 2.6v5.4c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6.1z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
  ticket: '<path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2z"/><path d="M10 6.5v2M10 11v2M10 15.5v2"/>',
  cards: '<rect x="8" y="3.5" width="11" height="15" rx="2"/><path d="M5.8 6.3l-.9.3a1.6 1.6 0 0 0-1 2l3.6 10.7a1.6 1.6 0 0 0 2 1l3.7-1.3"/>',
  ban: '<circle cx="12" cy="12" r="8"/><path d="M6.4 6.4l11.2 11.2"/>',
  library: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M9 9.5v5M6.5 12h5M15.5 10.5h.01M16.5 13.5h.01"/>',
  hills: '<path d="M3 18.500L9 8l3.600 6.200M11 18.500l5-7.500 5 7.500zM3 18.500h18"/><circle cx="16.500" cy="5.800" r="1.800"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  camera: '<path d="M4 8.8A1.6 1.6 0 0 1 5.6 7.2h2.1l1.3-2.1h6l1.3 2.1h2.1A1.6 1.6 0 0 1 20 8.8v8.6a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 17.4z"/><circle cx="12" cy="13" r="3.4"/>',
  cross: '<path d="M6 6l12 12M18 6L6 18"/>',
  book: '<path d="M4.5 5.5c2.5-1 5-1 7.5.5v13c-2.5-1.5-5-1.5-7.5-.5zM19.5 5.5c-2.5-1-5-1-7.5.5v13c2.5-1.5 5-1.5 7.5-.5z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4"/>',
  download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
  upload: '<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 19.5h14"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L11.5 6.8M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10 10.5v6M14 10.5v6"/>',
  undo: '<path d="M9 8.5H15a4.5 4.5 0 0 1 0 9H9M9 8.5l3.5-3.5M9 8.5l3.5 3.5"/>',
  shuffle: '<path d="M4 7h3.5c4 0 5 10 9 10H20M4 17h3.5c1.5 0 2.5-1.4 3.3-3.2M13.2 10.2C14 8.4 15 7 16.5 7H20M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5"/>',
  cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.4 1.6A3.8 3.8 0 0 1 17 18.5z"/>',
  inbox: '<path d="M4 13.5l2.4-7.2A2 2 0 0 1 8.3 5h7.4a2 2 0 0 1 1.9 1.3l2.4 7.2v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 13.5h4.5l1 2h5l1-2H20"/>',
  chart: '<path d="M4 19.5h16M5 15l4.5-4.5 3.5 3L19 7.5M15 7.5h4v4"/>',
  bowl: '<path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0z"/><path d="M9 8c0-1.4 1-1.6 1-3M13 8c0-1.4 1-1.6 1-3"/>',
  tv: '<rect x="3.5" y="7" width="17" height="12" rx="2.5"/><path d="M8.5 3.5L12 7l3.5-3.5"/>',
  note: '<path d="M6 4h12v11l-5 5H6z"/><path d="M18 15h-5v5M9 8.5h6M9 12h4"/>',
  stretch: '<circle cx="14.500" cy="4.800" r="1.800"/><path d="M13 8.500c-2 2.500-3 4-3 6.500M13 8.500L18.500 6M12 10l5.500 1.500M10 15l-5 3.500M10 15l4 1.500 1 4"/>',
  controller: '<path d="M8 8h8a5 5 0 0 1 4.800 3.800l.7 3.200a2.300 2.300 0 0 1-4 2L15.500 15h-7l-2 2a2.300 2.300 0 0 1-4-2l.7-3.200A5 5 0 0 1 8 8z"/><path d="M8.500 10.500v2.500M7.200 11.800h2.600M15.500 11.800h.01"/>',
  swap: '<path d="M4 8.500h14M14.500 5L18 8.500 14.500 12M20 15.500H6M9.500 12L6 15.500 9.500 19"/>',
  bell: '<path d="M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500H5zM10 20.500h4"/>',
  tag: '<path d="M4 12.500V5.500A1.500 1.500 0 0 1 5.500 4h7L20 11.500a1.800 1.800 0 0 1 0 2.500L14 20a1.800 1.800 0 0 1-2.500 0z"/><circle cx="8.500" cy="8.500" r="1.200"/>',
  crown: '<path d="M4 8l4 4 4-7 4 7 4-4-1.500 10.500h-13zM6 21h12"/>',
  rink: '<rect x="3" y="6" width="18" height="12" rx="5"/><path d="M12 6v12M8 6v12M16 6v12"/><circle cx="12" cy="12" r="1.600"/>',
  hammer: '<path d="M9 6.200L12.600 2.600l3 1.400 5.400 5.400-3.600 3.600z" fill="black"/><path d="M12.500 9.700L3.500 18.700a1.500 1.500 0 0 0 2.100 2.100l9-9"/>',
  anvil: '<path d="M8.500 6.500h12v2.200c-3 .2-4.700 1.400-5 3.600v2.200h1.600a1.500 1.500 0 0 1 1.500 1.500v2H8v-2a1.500 1.500 0 0 1 1.500-1.500h1.300v-2c-.2-1.500-1.200-2.200-3.300-2.400C5 9.800 3.600 8.700 3.200 6.500z"/>',
  chest: '<path d="M4 11h16v8.500H4zM4 11c0-4 1.800-6.500 4.500-6.500h7c2.700 0 4.500 2.500 4.500 6.500M10.500 11v3.500h3V11"/>',
  swords: '<path d="M5 4l11.500 11.500M19 4L7.500 15.500M13.500 18.500l5-5M10.500 18.500l-5-5M16.500 16.500l3 3M7.500 16.500l-3 3"/>',
  blueprint: '<circle cx="12" cy="5.200" r="2.100"/><path d="M12 3.100V1.800M11 7.100L5.600 20.500M13 7.100l5.400 13.400M7.900 14.800c2.600 1.700 5.600 1.700 8.200 0"/>',
  sliders: '<path d="M4 7.500h8.500M17.500 7.500H20M4 16.500h2.500M11.500 16.500H20"/><circle cx="15" cy="7.500" r="2.500"/><circle cx="9" cy="16.500" r="2.500"/>',
  grid: '<rect x="4" y="4" width="6.500" height="6.500" rx="1.800"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.800"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.800"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.800"/>',
};

function set(el: Element, attr: string, value: string | undefined) {
  if (value) { if (el.getAttribute(attr) !== value) el.setAttribute(attr, value); }
  else if (el.hasAttribute(attr)) el.removeAttribute(attr);
}

function decorate() {
  document.querySelectorAll(SCROLLERS).forEach((el) => {
    const on = placed.has(el) ? null : el.querySelector(':scope > .on, :scope > .active');
    if (on) { placed.add(el); middle(el, on, false); }
    fade(el);
  });
  document.querySelectorAll('img:not([data-seen])').forEach((img) => {
    img.setAttribute('data-seen', '');
    if (!(img as HTMLImageElement).complete) img.setAttribute('data-wait', String(performance.now()));
  });
}

/** Rows of chips that scroll sideways fade out at the edge that has more to show. */
const SCROLLERS = '.chip-scroll, .tabs:not(.lists), .type-bar';
function fade(el: Element) {
  const { scrollLeft: x, scrollWidth: w, clientWidth: c } = el as HTMLElement;
  const v = w - c > 4 ? (x > 4 ? 'l' : '') + (x < w - c - 4 ? 'r' : '') : '';
  set(el, 'data-fade', v || undefined);
}

/** The chosen one of such a row is never left half out of sight: it stands in the middle at first, and comes there after a tap. */
const placed = new WeakSet<Element>();
function middle(row: Element, one: Element, soft: boolean) {
  if (row.scrollWidth - row.clientWidth < 5) return;
  const r = row.getBoundingClientRect(), o = one.getBoundingClientRect();
  row.scrollBy({ left: o.left + o.width / 2 - r.left - r.width / 2, behavior: soft && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
}

/** Icon shapes as CSS variables, then a watch on the page for new rows and pictures. */
export function initDecor() {
  const svg = (body: string) =>
    `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>${body.replace(/"/g, "'")}</svg>`)}")`;
  const style = document.createElement('style');
  // Three that ui.css itself needs: the date field's calendar, a search field's cross and the tick in a checkbox.
  const root = `:root{--i-calendar:${svg(PATHS.calendar)};--i-cross:${svg(PATHS.cross)};--i-tick:${svg(PATHS.check.replace('/>', ' stroke-width="3"/>').replaceAll('"', "'"))}}\n`;
  style.textContent = root + Object.entries(PATHS).map(([k, b]) => `[data-ico="${k}"]{--ico:${svg(b)}}`).join('\n');
  document.head.appendChild(style);
  let queued = false;
  const run = () => { queued = false; decorate(); };
  const observer = new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(run); } });
  const start = () => { observer.observe(document.body, { childList: true, subtree: true }); decorate(); };
  document.addEventListener('scroll', (e) => { const t = e.target; if (t instanceof Element && t.matches(SCROLLERS)) fade(t); }, { capture: true, passive: true });
  document.addEventListener('click', (e) => {
    const row = e.target instanceof Element ? e.target.closest(SCROLLERS) : null;
    const one = row && [...row.children].find((x) => x.contains(e.target as Element));
    if (row && one) requestAnimationFrame(() => { if (one.isConnected) middle(row, one, true); });
  });
  // A picture that fails to load is hidden instead of showing the browser's broken-image icon.
  document.addEventListener('error', (e) => {
    const t = e.target;
    if (t instanceof HTMLImageElement || t instanceof SVGImageElement) { t.setAttribute('data-broken', ''); t.removeAttribute('data-wait'); }
  }, true);
  // A picture still downloading shimmers (data-wait); when it arrives it fades in. One the phone had is there within a few frames: it simply stands.
  // By hand, not by a rule: a rule plays again each time the view it is in was hidden and comes back. `--come: none` for one that should not.
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  document.addEventListener('load', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLImageElement || t instanceof SVGImageElement)) return;
    t.removeAttribute('data-broken');
    const since = t.getAttribute('data-wait');
    if (since == null) return;
    t.removeAttribute('data-wait');
    if (performance.now() - Number(since) > 200 && !calm.matches && getComputedStyle(t).getPropertyValue('--come').trim() !== 'none') t.animate([{ opacity: 0 }, {}], { duration: 500, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }, true);
  window.addEventListener('resize', () => document.querySelectorAll(SCROLLERS).forEach(fade));
  if (document.body) start(); else window.addEventListener('DOMContentLoaded', start);
}
