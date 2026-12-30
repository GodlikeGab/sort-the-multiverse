import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Modal, useSheetClose } from './Modal';
import { play } from './sound';

/**
 * What the app says and asks, in its own look instead of the browser's grey boxes (December 2026).
 * `say` shows one line above the dock, with a button when there is something to do about it (Undo);
 * `ask` and `askText` are questions on a small sheet. AppFrame holds the one <SayHost />.
 */
interface Line { key: number; text: string; label?: string; run?: () => unknown; ms: number }
interface Question { key: number; title: string; body?: string; yes: string; danger: boolean; text?: string; label?: string; done: (v: string | null) => void }

let state: { line: Line | null; ask: Question | null } = { line: null, ask: null };
let keys = 0;
const subs = new Set<() => void>();
const set = (patch: Partial<typeof state>) => { state = { ...state, ...patch }; subs.forEach((f) => f()); };

/** One line above the dock. With `undo`, a button that takes the change back while the line shows. */
export function say(text: string, undo?: () => unknown, more: { label?: string; ms?: number } = {}) {
  set({ line: { key: ++keys, text, run: undo, label: more.label ?? 'Undo', ms: more.ms ?? (undo ? 6500 : 2800) } });
}
/** For what the app says of its own accord: it waits for a line that offers something ("This phone lost its data", Restore) instead of taking its place. */
export function whenQuiet(run: () => void) { if (state.line?.run) window.setTimeout(() => whenQuiet(run), 1500); else run(); }
const question = (q: Omit<Question, 'key' | 'done'>) => new Promise<string | null>((done) => {
  state.ask?.done(null);
  set({ ask: { ...q, key: ++keys, done } });
});
/** A yes-or-no question. `danger` makes the yes red: use it when something is lost. */
export const ask = (title: string, q: { yes: string; body?: string; danger?: boolean }) =>
  question({ title, body: q.body, yes: q.yes, danger: !!q.danger }).then((v) => v != null);
/** A question answered with a few words; null when it was closed. */
export const askText = (title: string, q: { yes?: string; value?: string; label: string; body?: string }) =>
  question({ title, body: q.body, yes: q.yes ?? 'Save', danger: false, text: q.value ?? '', label: q.label }).then((v) => (v == null ? null : v.trim()));

function Ask({ q, answer }: { q: Question; answer: { current: string | null } }) {
  const close = useSheetClose();
  const box = useRef<HTMLInputElement>(null);
  const yes = () => { answer.current = box.current?.value ?? 'yes'; close(); };
  return (
    <form className="ask" onSubmit={(e) => { e.preventDefault(); yes(); }}>
      <h2>{q.title}</h2>
      {q.body && <p>{q.body}</p>}
      {q.text != null && <input ref={box} className="input" defaultValue={q.text} aria-label={q.label} autoFocus onFocus={(e) => e.currentTarget.select()} enterKeyHint="done" />}
      <div className="row pair">
        <button type="button" className="btn" onClick={close}>{q.danger ? 'Keep' : 'Cancel'}</button>
        <button type="submit" className={`btn ${q.danger ? 'danger solid' : 'primary'}`}>{q.yes}</button>
      </div>
    </form>
  );
}

export function SayHost() {
  const { line, ask: q } = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state);
  const answer = useRef<string | null>(null);
  useEffect(() => {
    if (!line) return;
    const t = window.setTimeout(() => { if (state.line?.key === line.key) set({ line: null }); }, line.ms);
    return () => window.clearTimeout(t);
  }, [line]);
  return (
    <>
      <div className="say-live" role="status" aria-live="polite">
        {line && (
          <div className="toast" key={line.key} style={{ '--ms': `${line.ms}ms` } as React.CSSProperties}>
            <span>{line.text}</span>
            {line.run && <button type="button" onClick={() => { const { run } = line; set({ line: null }); play('toggle'); void run?.(); }}>{line.label}</button>}
          </div>
        )}
      </div>
      {q && (
        <Modal key={q.key} narrow onClose={() => { const v = answer.current; answer.current = null; set({ ask: null }); q.done(v); }}>
          <Ask q={q} answer={answer} />
        </Modal>
      )}
    </>
  );
}
