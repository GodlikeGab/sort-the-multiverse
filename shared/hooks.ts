import { useCallback, useEffect, useRef, useState } from 'react';

export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * Words being typed: kept a moment after the last key, and at once when the field or the app goes
 * away, so nothing typed is ever lost. Gives the text, what to call as it changes, and a way to keep
 * it now (before deleting the thing it belongs to, say).
 */
export function useTyped(value: string, save: (text: string) => void) {
  const [text, setText] = useState(value);
  const box = useRef({ kept: value, text: value, save, t: 0 });
  box.current.save = save;
  const keep = useCallback(() => {
    const b = box.current;
    window.clearTimeout(b.t);
    if (b.text !== b.kept) { b.kept = b.text; b.save(b.text); }
  }, []);
  useEffect(() => {
    const hide = () => { if (document.visibilityState === 'hidden') keep(); };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); keep(); };
  }, [keep]);
  const type = (v: string) => { box.current.text = v; setText(v); window.clearTimeout(box.current.t); box.current.t = window.setTimeout(keep, 600); };
  return [text, type, keep] as const;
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
