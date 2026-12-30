declare const __APP_LOGO__: string; // this app's own logo, built in (vite.config.ts), so an old saved file can never show instead

/**
 * The opening moment (December 2026): when the app starts, its logo (or `mark`, the app's own sign) lights up
 * in the middle of the black screen, then drops into its place in the dock (where it has one) while the page
 * appears behind it. It never catches a tap, lasts under a second, and is skipped with reduced motion.
 * Black from its first moment (.launch in ui.css), or the page would show, go, and come again.
 */
export function launch(mark = __APP_LOGO__) {
  if (typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!document.body.animate || document.visibilityState === 'hidden') return;
  const el = document.createElement('div');
  el.className = 'launch';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<i></i><img alt="">';
  el.querySelector('img')!.src = mark;
  document.body.appendChild(el);
  const [glow, logo] = [el.children[0], el.children[1]] as HTMLElement[];
  // It lights up, then goes where the dock's own logo stands by then (its middle, in this screen's size).
  const [IN, OUT] = [430, 470];
  // The dock's own waits until this one hangs in its place: never two at once. When both go is settled first, whatever becomes of the rest.
  const root = document.documentElement;
  root.classList.add('launching');
  window.setTimeout(() => root.classList.remove('launching'), IN + OUT * 0.88);
  window.setTimeout(() => el.remove(), IN + OUT + 40);
  logo.animate([
    { transform: 'scale(0.82)', opacity: 0 },
    { transform: 'scale(1)', opacity: 1, offset: 0.7, easing: 'ease-out' },
    { transform: 'scale(1)', opacity: 1 },
  ], { duration: IN, fill: 'both' });
  glow.animate([{ transform: 'scale(0.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 0.8 }], { duration: IN, fill: 'both', easing: 'ease-out' });
  window.setTimeout(() => {
    const to = document.querySelector('.dock-home :is(svg, img):not(.tab-ico)')?.getBoundingClientRect();
    const at = logo.getBoundingClientRect();
    const end = to?.width
      ? `translate(${to.left + to.width / 2 - at.left - at.width / 2}px, ${to.top + to.height / 2 - at.top - at.height / 2}px) scale(${to.width / at.width})`
      : 'scale(1.1)';
    logo.animate([
      { transform: 'scale(1)', opacity: 1, easing: 'cubic-bezier(0.5, 0, 0.1, 1)' },
      { transform: end, opacity: to?.width ? 1 : 0, offset: 0.88 },
      { transform: end, opacity: 0 },
    ], { duration: OUT, fill: 'both' });
    glow.animate([{ transform: 'scale(1)', opacity: 0.8 }, { transform: 'scale(2.4)', opacity: 0 }], { duration: OUT * 0.8, fill: 'both', easing: 'ease-out' });
    el.animate([{ backgroundColor: '#000' }, { backgroundColor: 'rgba(0,0,0,0)', offset: 0.7 }, { backgroundColor: 'rgba(0,0,0,0)' }], { duration: OUT, fill: 'both' });
  }, IN);
}
