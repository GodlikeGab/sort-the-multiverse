import { None, Switch } from './bits';
import { useEffect, useRef, useState } from 'react';
import { APP_ID } from './app';
import { TONGUE } from './day';
import { ask } from './say';
import { play, setSoundsOn, soundsOn } from './sound';
import { exportBackup, importBackup, storageInfo } from './store';
import {
  backupByHand, connectCloud, disconnectCloud, keepThisDevice, listLocalSnapshots, needsLook, preserveCurrent,
  restoreFromCloud, restoreLocal, useBackupStatus,
} from './autosave';

const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Sort%20the%20Multiverse%20backup';

/** Only Sort the Multiverse has projects, swipes and decisions; the other apps say it plainly. */
const MAGIC = APP_ID === 'magic';

export function when(iso: string | null) {
  if (!iso) return 'never';
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 90) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString(TONGUE, { day: 'numeric', month: 'short', year: 'numeric' });
}

type Snap = Awaited<ReturnType<typeof listLocalSnapshots>>[number];

export default function BackupPage() {
  const st = useBackupStatus();
  const [token, setToken] = useState('');
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [snaps, setSnaps] = useState<Snap[]>([]), [turn, setTurn] = useState(0);
  const [info, setInfo] = useState<{ persisted: boolean; usedMb: number | null } | null>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => { storageInfo().then(setInfo); }, []);
  useEffect(() => { listLocalSnapshots().then((s) => setSnaps([...s].sort((a, b) => Number(b.id === 'latest') - Number(a.id === 'latest'))), () => {}); }, [st.lastLocal, turn]);

  /** Runs an action with a busy state and a result message. */
  const act = async (fn: () => Promise<string>) => {
    setBusy(true);
    setMsg(null);
    try {
      setMsg({ text: await fn(), ok: true });
    } catch (e) {
      setMsg({ text: (e as Error).message, ok: false });
    }
    setBusy(false);
    setProgress(null);
    setTurn((n) => n + 1); // a restore has set aside what was here
  };
  /** Asks first, since what is on the phone (or on GitHub) is replaced. */
  const sure = async (title: string, fn: () => Promise<string>, yes = 'Replace') => {
    if (await ask(title, { yes, danger: true, body: yes === 'Replace' ? 'What is here now is kept as a snapshot first, so this can be undone.' : undefined })) await act(fn);
  };
  const onProgress = (done: number, total: number) => setProgress(`Re-downloading cards… ${done.toLocaleString()} of ${total.toLocaleString()}`);
  const restored = (r: { projects: number; note: string | null }) => [MAGIC ? `Restored ${r.projects} project${r.projects === 1 ? '' : 's'}.` : 'Restored.', r.note].filter(Boolean).join(' ');

  const connect = () => act(async () => {
    const r = await connectCloud(token);
    setToken('');
    return r.kind === 'connected'
      ? 'Connected. A backup was uploaded and read back successfully.'
      : 'Connected. A backup already exists on GitHub; choose below what to do with it.';
  });

  /** Where a token comes from and where it goes: the first one, and a new one after GitHub refused the old. */
  const tokenBox = <>
    <ol className="steps">
      <li>
        <a href={TOKEN_URL} target="_blank" rel="noreferrer">Create an access token on GitHub</a>.
        Leave only <strong>gist</strong> ticked, set <strong>Expiration</strong> to <strong>No expiration</strong>, and tap Generate.
      </li>
      <li>Copy the token GitHub shows you and paste it here.</li>
    </ol>
    <div className="stack">
      <input className="input" type="password" autoComplete="off" autoCapitalize="none"
        spellCheck={false} placeholder="Paste the token (starts with ghp_)" aria-label="GitHub access token"
        value={token} onChange={(e) => setToken(e.target.value)} />
      <button className="btn primary" onClick={connect} disabled={busy || !token.trim()}>Connect</button>
    </div>
  </>;

  const fault = st.error && st.error !== msg?.text && <p className={`small mid-line ${st.soft ? 'muted' : 'error'}`}>{st.error}</p>; // said once: what came of a tap stands at the top already
  const leave = (
    <button className="btn ghost wide-btn" disabled={busy}
      onClick={() => void ask('Stop automatic uploads?', { yes: 'Stop', body: 'The backup already on GitHub stays there.' }).then((ok) => { if (ok) disconnectCloud(); })}>
      Disconnect
    </button>
  );

  const cloudOk = !!st.cloud && !st.error && !st.conflict;
  const trouble = needsLook(st);
  const safe = 1 + Number(!!st.lastLocal) + Number(cloudOk);
  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div className={`safe-hero ${trouble ? 'bad' : safe === 3 ? '' : 'part'}`}>
        <div className="safe-ring">
          <svg viewBox="0 0 208 208" aria-hidden>
            {[0, 1, 2].map((i) => <circle key={i} className={i < safe ? 'on' : ''} cx="104" cy="104" r="96" pathLength={300} strokeDasharray="82 218" strokeDashoffset={-(i * 100 + 9)} />)}
          </svg>
          <strong>{safe}/3</strong>
          <span className="small muted">copies</span>
        </div>
        <h1>{trouble ? 'Backup needs a look' : safe === 3 ? 'Everything is safe' : st.soft ? 'Waiting for a connection' : st.cloud ? 'Almost there' : 'Only on this phone'}</h1>
        <div className="safe-cols">
          <div className="ok"><strong>This phone</strong><span className="muted">saved instantly</span></div>
          <div className={st.lastLocal ? 'ok' : ''}><strong>Snapshots</strong><span className="muted">{when(st.lastLocal)}</span></div>
          <div className={cloudOk ? 'ok' : ''}><strong>GitHub</strong><span className="muted">{st.cloud ? when(st.lastCloud) : 'not set up'}</span></div>
        </div>
        {st.busy && <span className="muted small">Backing up…</span>}
        {!st.cloud && fault}
        {msg && <p className={msg.ok ? 'small' : 'small error'}>{msg.text}</p>}
        {progress && <p className="small muted">{progress}</p>}
      </div>

      <div className="folds">
      <details className="fold" open={(trouble && st.cloud) || undefined}>
        <summary>Automatic backup to GitHub</summary>
        <div className="fold-body stack">
        {!st.cloud ? <>
          <p className="muted">
            {MAGIC
              ? 'Your progress is uploaded to a secret gist in your own GitHub account a few seconds after you stop swiping. It is free, and only decisions and card names are stored there.'
              : 'Your data is uploaded to a secret gist in your own GitHub account a few seconds after your last change. It is free, and only you can see it.'}
          </p>
          {tokenBox}
          <span className="hint">The token stays on this phone. It can only read and write your gists, nothing else in your account.</span>
        </> : <>
          {st.conflict ? (
            <div className="stack">
              <p className="notice mid-line">
                {st.conflict.shrunk
                  ? <>This phone holds much less than the backup it sent to GitHub{st.conflict.savedAt ? ` ${when(st.conflict.savedAt)}` : ''}, as if it had lost its storage. Nothing is uploaded over that backup until you choose.</>
                  : <>GitHub holds a backup{st.conflict.savedAt ? ` from ${when(st.conflict.savedAt)}` : ''} that did not come from this phone as it is now. Automatic uploads are paused until you choose.</>}
              </p>
              {fault}
              {st.refused && tokenBox}
              <button className="btn primary" disabled={busy}
                onClick={() => void sure('Replace everything on this phone with the GitHub backup?', async () => restored(await restoreFromCloud(onProgress)))}>
                Restore the GitHub backup here
              </button>
              <button className="btn" disabled={busy}
                onClick={() => void sure('Overwrite the GitHub backup with what is on this phone?', async () => { await keepThisDevice(); return 'The GitHub backup now matches this phone.'; }, 'Overwrite')}>
                Keep this phone’s data
              </button>
              {leave}
            </div>
          ) : (
            <>
              <p className={`cloud-line ${!st.error ? 'ok' : st.soft ? 'soft' : 'bad'}`}><strong>{!st.error ? 'Connected' : st.soft ? 'Waiting for a connection' : 'Backup failing'}</strong>
                <span className="small muted">Last upload {when(st.lastCloud)}{st.pending && !st.busy ? ', changes waiting' : ''}</span></p>
              {fault}
              {st.refused && tokenBox}
              <div className="row pair">
                <button className="btn" disabled={busy || st.busy} onClick={() => act(async () => { await backupByHand(); return 'Backed up.'; })}>Back up now</button>
                <button className="btn" disabled={busy}
                  onClick={() => void sure('Replace everything on this phone with the GitHub backup?', async () => restored(await restoreFromCloud(onProgress)))}>
                  Restore
                </button>
              </div>
              {leave}
            </>
          )}
        </>}
        </div>
      </details>

      <details className="fold">
        <summary>Snapshots on this phone</summary>
        <div className="fold-body stack">
        <p className="muted">
          Kept automatically: the latest state and one per day for the last five days you used the app. Use one to go back
          after a mistake{MAGIC ? ', such as deleting a project' : ''}.
        </p>
        {!snaps.length && <None>None yet. The first one is taken shortly after you start using the app.</None>}
        <div>
          {snaps.map((s) => (
            <div key={s.id} className="snap-row">
              <div>
                <strong>{s.id === 'latest' ? 'Latest' : new Date(s.savedAt).toLocaleDateString(TONGUE, { weekday: 'short', day: 'numeric', month: 'short' })}</strong>
                <span className="muted small">
                  {[new Date(s.savedAt).toLocaleTimeString(TONGUE, { hour: 'numeric', minute: '2-digit' }),
                    MAGIC && `${s.projects} project${s.projects === 1 ? '' : 's'}, ${s.reviewed.toLocaleString()} decisions`,
                    s.id.startsWith('safety:') && 'before a delete or restore'].filter(Boolean).join(', ')}
                </span>
              </div>
              <button className="btn sm" disabled={busy}
                onClick={() => void sure('Go back to this snapshot?', async () => restored(await restoreLocal(s.id, onProgress)))}>
                Restore
              </button>
            </div>
          ))}
        </div>
        </div>
      </details>

      <details className="fold">
        <summary>Backup file</summary>
        <div className="fold-body stack">
        <p className="muted">A complete copy in one file, to keep wherever you like or to move to another device by hand.</p>
        <div className="row pair">
          <button className="btn" disabled={busy} onClick={() => act(async () => { await exportBackup(); return 'Backup file saved to your downloads.'; })}>Save backup file</button>
          <button className="btn" disabled={busy} onClick={() => file.current?.click()}>Restore from file</button>
          <input ref={file} type="file" accept="application/json,.json" hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void sure('Replace everything on this phone with the backup file?', async () => restored(await importBackup(f, onProgress, preserveCurrent)));
            }} />
        </div>
        {info && (
          <p className="muted small">
            {info.persisted ? 'The phone has marked this app’s storage as protected.' : 'Add the app to your home screen so the phone protects its storage.'}
            {info.usedMb != null && ` ${info.usedMb.toFixed(1)} MB used.`}
          </p>
        )}
        </div>
      </details>

      <SoundsPanel />

      <details className="fold">
        <summary>App version</summary>
        <div className="fold-body stack">
        <p className="version-line">{__APP_VERSION__}</p>
        <p className="muted small">Screen: {screenInfo()}</p>
        <button className="btn wide-btn" disabled={busy} onClick={() => act(async () => { await updateApp(); return 'Loading the newest version…'; })}>Get the newest version</button>
        <p className="muted small">Your data is not affected by updating.</p>
        </div>
      </details>
      </div>
    </main>
  );
}

/** Sounds on or off (sound.ts). Haptic ticks follow the phone's own settings. */
function SoundsPanel() {
  const [on, setOn] = useState(soundsOn());
  return (
    <Switch on={on} onChange={(v) => { setSoundsOn(v); setOn(v); if (v) play('success'); }}>Sounds</Switch>
  );
}

/** Size facts for layout questions: the status bar space iOS reports, and the window. */
function screenInfo() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;visibility:hidden;padding-top:env(safe-area-inset-top)';
  document.body.appendChild(probe);
  const top = parseFloat(getComputedStyle(probe).paddingTop) || 0;
  probe.remove();
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  // An iPhone can hold a site at 115 % (Safari's page zoom): the page then has fewer points than the screen.
  const zoom = Math.round((Math.min(screen.width, screen.height) / Math.min(window.innerWidth, window.innerHeight)) * 100);
  return `top ${top}px · ${window.innerWidth}×${window.innerHeight} · ${standalone ? 'installed' : 'browser'}${standalone && zoom !== 100 ? ` · zoom ${zoom}%` : ''}`;
}

/**
 * Throws away the app's saved copy of itself (not your data) and reloads, so the newest published
 * version is fetched. Without a connection that copy is the only one there is: it stays until the
 * server has answered. The other apps of the same site keep their files, and pictures are never old.
 */
async function updateApp() {
  const answer = await fetch('./', { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(10_000) }).catch(() => null); // HEAD: not answered from the saved copy
  if (!answer?.ok) throw new Error('The newest version can’t be reached right now. Try again in a moment.');
  try {
    for (const k of await caches.keys()) if (k.startsWith(`stm-shell-${APP_ID}-`)) await caches.delete(k);
    await (await navigator.serviceWorker?.getRegistration())?.update();
    navigator.serviceWorker?.controller?.postMessage('fill');
  } catch { /* nothing saved, or no worker: the page itself still comes fresh */ }
  location.reload();
}
