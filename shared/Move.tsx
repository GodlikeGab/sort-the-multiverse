import { useEffect, useRef, useState } from 'react';
import { APPS, appUrl, THIS_APP } from './app';
import { restoreFromHubGist } from './autosave';
import { autoCopyFromHub, bringIn, copySlice, hasOwnData, moveSettled, settleMove, sliceText } from './transfer';
import { download } from './store';

/**
 * Shown at the top of a separate app's first page until its data has been brought over
 * from the old all-in-one app (or the owner starts fresh). Where the old data is visible
 * (same browser storage) it is copied without asking.
 */
export function MoveIn() {
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [paste, setPaste] = useState(false);
  const [gist, setGist] = useState(false);
  const [token, setToken] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void (async () => {
      if (moveSettled()) return;
      const n = await autoCopyFromHub().catch(() => 0);
      if (n) { location.reload(); return; }
      if (await hasOwnData()) { settleMove('had data'); return; }
      setShow(true);
    })();
  }, []);
  if (!show || !THIS_APP) return null;

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg({ text: 'Done. Reloading…', ok: true });
      setTimeout(() => location.reload(), 600);
    } catch (e) {
      setMsg({ text: (e as Error).message, ok: false });
      setBusy(false);
    }
  };
  const pasteNow = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) return run(() => bringIn(text));
    } catch { /* the browser said no: paste into the box instead */ }
    setPaste(true);
    setTimeout(() => box.current?.focus(), 50);
  };

  return (
    <section className="panel stack move-in" style={{ margin: '12px 12px 0' }}>
      <strong>Bring your {THIS_APP.name} data over</strong>
      <p className="small muted" style={{ margin: 0 }}>
        In the old all-in-one app: Data → <em>Move to the separate apps</em> → <em>Copy {THIS_APP.name}</em>. Then come back here and tap Paste.
      </p>
      <div className="row">
        <button className="btn primary" disabled={busy} onClick={() => void pasteNow()}>Paste</button>
        <button className="btn" disabled={busy} onClick={() => file.current?.click()}>Backup file</button>
        <button className="btn ghost sm" disabled={busy} onClick={() => setGist(!gist)}>From GitHub backup</button>
      </div>
      {paste && (
        <div className="stack" style={{ gap: 6 }}>
          <textarea ref={box} className="input" rows={3} aria-label="Paste the copied data here" />
          <button className="btn sm" disabled={busy} onClick={() => { const t = box.current?.value.trim(); if (t) void run(() => bringIn(t)); }}>Bring it in</button>
        </div>
      )}
      {gist && (
        <form className="row" style={{ flexWrap: 'nowrap' }} onSubmit={(e) => { e.preventDefault(); void run(() => restoreFromHubGist(token)); }}>
          <input className="input" type="password" value={token} placeholder="GitHub access token" aria-label="GitHub access token" onChange={(e) => setToken(e.target.value)} />
          <button className="btn sm" disabled={busy || !token.trim()}>Restore</button>
        </form>
      )}
      <input ref={file} type="file" accept=".json,.txt,application/json,text/plain" hidden onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (f) void run(() => bringIn(f));
      }} />
      {msg && <p className={`small ${msg.ok ? '' : 'error'}`} style={{ margin: 0 }}>{msg.text}</p>}
      <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} disabled={busy}
        onClick={() => { if (confirm(`Start ${THIS_APP!.name} empty? You can still bring data in later from Data → Restore from file.`)) { settleMove('fresh'); setShow(false); } }}>
        Start fresh instead
      </button>
    </section>
  );
}

/** The old all-in-one app's Data page: copy each app's part for the separate apps. */
export function MoveOut() {
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const others = APPS.filter((a) => a.id !== 'magic');
  return (
    <section className="panel stack">
      <h2 style={{ margin: 0 }}>Move to the separate apps</h2>
      <p className="small muted" style={{ margin: 0 }}>
        For each app: tap <em>Copy</em> here, open its link and add it to the home screen (Share → Add to Home Screen), open the new app and tap <em>Paste</em>.
        Nothing is removed from this app. Sort the Multiverse stays here.
      </p>
      <div className="stack" style={{ gap: 8 }}>
        {others.map((a) => (
          <div key={a.id} className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
            <a href={appUrl(a.id)} target="_blank" rel="noreferrer"><strong>{a.name}</strong></a>
            <span className="row" style={{ flexWrap: 'nowrap' }}>
              <button className="btn sm primary" onClick={() => {
                copySlice(a.id)
                  .then((n) => setMsg({ text: `${a.name}: ${n} record${n === 1 ? '' : 's'} copied. Now open the ${a.name} app and tap Paste.`, ok: true }))
                  .catch((e) => setMsg({ text: `Could not copy (${(e as Error).message}). Use File instead.`, ok: false }));
              }}>Copy</button>
              <button className="btn sm ghost" onClick={() => void sliceText(a.id).then((r) => download(`${a.id}-move-${new Date().toISOString().slice(0, 10)}.txt`, r.text, 'text/plain'))}>File</button>
            </span>
          </div>
        ))}
      </div>
      {msg && <p className={`small ${msg.ok ? '' : 'error'}`} style={{ margin: 0 }}>{msg.text}</p>}
    </section>
  );
}
