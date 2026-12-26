let stand: HTMLInputElement | null = null;

/**
 * An iPhone opens its keyboard only for a field that is given the focus within the tap itself. The field of
 * the page to come is not there yet, so one that nobody sees takes it, and hands it over (`passKeyboard`).
 */
export function wakeKeyboard() {
  if (!matchMedia('(pointer: coarse)').matches) return;
  stand?.remove();
  const el = (stand = document.createElement('input'));
  el.type = 'search';
  el.setAttribute('aria-hidden', 'true');
  el.tabIndex = -1;
  el.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;border:0;padding:0;font-size:16px;pointer-events:none';
  document.body.append(el);
  el.focus({ preventScroll: true });
  window.setTimeout(() => { if (stand === el) { el.remove(); stand = null; } }, 2500);
}

/** The field it was opened for takes over. */
export function passKeyboard(to: HTMLInputElement | null) {
  to?.focus({ preventScroll: true });
  stand?.remove();
  stand = null;
}
