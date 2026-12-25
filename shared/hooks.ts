import { useEffect, useState, type PointerEvent } from 'react';

export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Copies text; falls back to execCommand because phones on http:// have no clipboard API. */
export async function copyText(text: string, fallbackEl?: HTMLTextAreaElement | null) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall through */ }
  const el = fallbackEl ?? document.createElement('textarea');
  if (!fallbackEl) {
    el.value = text;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
  }
  el.focus();
  el.select();
  el.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  if (!fallbackEl) el.remove();
  return ok;
}

/** For a row of `n` equal bars: a tap picks the nearest one, and a finger sliding along reads each in turn. */
export const scrub = (n: number, pick: (i: number) => void) => {
  const read = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (r.width) pick(Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * n))));
  };
  return { style: { touchAction: 'pan-y' as const }, onPointerDown: read, onPointerMove: read };
};
