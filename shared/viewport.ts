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

export function initViewport() {
  measure();
  const again = () => { measure(); for (const ms of [120, 400, 1200]) window.setTimeout(measure, ms); };
  again();
  window.addEventListener('resize', measure);
  window.addEventListener('orientationchange', again);
  window.addEventListener('pageshow', again);
  window.addEventListener('focusout', () => window.setTimeout(measure, 350));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') again(); });
}
