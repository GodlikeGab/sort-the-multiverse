declare const __APP_LOGO__: string; // this app's own logo, built in (vite.config.ts), so an old saved file can never show instead

/**
 * The opening moment (December 2026): when the app starts, its logo lights up in the middle of the
 * black screen, then drops into its place in the dock while the page appears behind it. It never
 * catches a tap, lasts under a second, and is skipped with reduced motion.
 */
export function launch() {
  if (typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!document.body.animate || document.visibilityState === 'hidden') return;
  const el = document.createElement('div');
  el.className = 'launch';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<i></i><img alt="">';
  el.querySelector('img')!.src = __APP_LOGO__;
  document.body.appendChild(el);
  const [glow, logo] = [el.children[0], el.children[1]] as HTMLElement[];
  const drop = Math.max(0, window.innerHeight / 2 - 62);
  const ms = 900;
  logo.animate([
    { transform: 'scale(0.7)', opacity: 0 },
    { transform: 'scale(1.06)', opacity: 1, offset: 0.3, easing: 'ease-out' },
    { transform: 'scale(1)', opacity: 1, offset: 0.5, easing: 'cubic-bezier(0.6, 0, 0.2, 1)' },
    { transform: `translateY(${drop}px) scale(0.36)`, opacity: 1, offset: 0.92 },
    { transform: `translateY(${drop}px) scale(0.36)`, opacity: 0 },
  ], { duration: ms, fill: 'both' });
  glow.animate([
    { transform: 'scale(0.3)', opacity: 0 },
    { transform: 'scale(1)', opacity: 0.9, offset: 0.35 },
    { transform: 'scale(2.6)', opacity: 0, offset: 0.8 },
    { transform: 'scale(2.6)', opacity: 0 },
  ], { duration: ms, fill: 'both' });
  el.animate([{ backgroundColor: '#000' }, { backgroundColor: '#000', offset: 0.45 }, { backgroundColor: 'rgba(0,0,0,0)', offset: 0.85 }, { backgroundColor: 'rgba(0,0,0,0)' }], { duration: ms, fill: 'both' });
  window.setTimeout(() => el.remove(), ms + 40); // removed even if the animation never ran
}
