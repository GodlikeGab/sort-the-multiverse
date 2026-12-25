/**
 * Handing things over (December 2026): the phone's share sheet where there is one, else a download or
 * the clipboard. Nothing leaves the phone unless the person picks where it goes.
 */
import { copyText } from './hooks';

/** False when the person closed the sheet. */
export async function shareFile(file: File): Promise<boolean> {
  // A computer saves the file; a phone hands it to the app you pick.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if ((e as Error).name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}

/** Shares plain text, or copies it where nothing can be shared. */
export async function shareText(text: string): Promise<'shared' | 'copied' | 'closed'> {
  if (navigator.share) {
    try { await navigator.share({ text }); return 'shared'; } catch (e) { if ((e as Error).name === 'AbortError') return 'closed'; }
  }
  await copyText(text);
  return 'copied';
}
