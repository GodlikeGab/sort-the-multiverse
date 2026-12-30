/**
 * Works out the real usable screen height and publishes it to CSS.
 *
 * An installed iPhone web app whose page extends under the status bar can report
 * a viewport that is too short by the status bar's height, which leaves an
 * unused strip at the bottom of the screen. CSS alone cannot see that, so this
 * measures it and sets two variables:
 *
 *   --app-h    the height to lay the app out in
 *   --gap-fix  how far below the reported bottom edge the screen really ends
 *
 * Everywhere else both come out as the normal viewport height and 0.
 *
 * iOS often corrects the height a moment after launch, or on coming back to the
 * app, without telling the page (owner report, December 2026: the dock was
 * sometimes half below the screen). So it is measured again at those moments,
 * a gap counts only when it is exactly the status bar, and the CSS lets
 * --gap-fix stretch backgrounds only: a control never goes below the reported edge.
 *
 * And a page rests exactly on the screen (owner report, December 2026: "slightly too large", one had to
 * scroll up a little although nothing was above). When the height changes under a page, or the keyboard
 * goes, iOS can leave it a few points down, or the whole view shifted under the fixed bars: both are put right.
 *
 * Nor can it be zoomed. Two fingers on it did, by accident, and it stayed like that: a little too large, a little to scroll
 * where nothing was above, the dock out of the picture. The page's own viewport line forbids it, ui.css (touch-action), and
 * `gesturestart` here, for an iPhone that listens to neither. In a browser's window a page may still be zoomed.
 */
function safeTop(): number {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;padding-top:env(safe-area-inset-top)';
  document.body.appendChild(probe);
  const px = parseFloat(getComputedStyle(probe).paddingTop) || 0;
  probe.remove();
  return px;
}

function measure() {
  // With the keyboard up the height says nothing about the screen.
  if (document.activeElement?.matches('input, textarea, select')) return;
  const reported = window.innerHeight;
  const standalone =
    (navigator as { standalone?: boolean }).standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches;
  const portrait = window.innerHeight >= window.innerWidth;
  let full = reported;
  if (standalone && portrait) {
    const top = safeTop();
    if (top > 0 && Math.abs(screen.height - reported - top) <= 2) full = screen.height;
  }
  const root = document.documentElement.style;
  root.setProperty('--app-h', `${full}px`);
  root.setProperty('--gap-fix', `${full - reported}px`);
}

/** A page this little down is not being read further down: it goes back to its top. */
const NEAR_TOP = 28;
let touching = false;
function rest() {
  if (touching || document.activeElement?.matches('input, textarea, select')) return;
  const y = window.scrollY, v = window.visualViewport;
  if (y > 0 && y <= NEAR_TOP && document.documentElement.scrollHeight > window.innerHeight) window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  // The view itself shifted, with no keyboard and no zoom to explain it: any scroll puts it straight.
  else if (v && v.scale === 1 && v.offsetTop > 0.5) { window.scrollTo(0, y + 1); window.scrollTo(0, y); }
}

export function initViewport() {
  measure();
  if ((navigator as { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches) document.addEventListener('gesturestart', (e) => e.preventDefault());
  const again = () => { measure(); for (const ms of [120, 400, 1200]) window.setTimeout(() => { measure(); rest(); }, ms); };
  again();
  window.addEventListener('resize', measure);
  window.addEventListener('orientationchange', again);
  window.addEventListener('pageshow', again);
  window.addEventListener('focusout', () => window.setTimeout(() => { measure(); rest(); }, 350));
  // Wherever a scroll ends: that close to the top, it ends at the top.
  let quiet = 0;
  const later = () => { window.clearTimeout(quiet); quiet = window.setTimeout(rest, 160); };
  window.addEventListener('touchstart', () => { touching = true; }, { passive: true });
  for (const e of ['touchend', 'touchcancel'] as const) window.addEventListener(e, (x) => { touching = x.touches.length > 0; later(); }, { passive: true });
  window.addEventListener('scroll', later, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') again(); });
}
