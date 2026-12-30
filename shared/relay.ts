/**
 * Some sources (Steam news, Bing News RSS) do not allow web pages to read them
 * directly, and this app has no server. Jina Reader (https://jina.ai/reader), a
 * free public service, fetches the address and returns its raw text with browser
 * access allowed. Trade-offs: it is a third party (it sees the addresses asked
 * for, here game titles and Steam app ids), and its free tier allows about 20
 * requests a minute.
 *
 * So requests stand in one line: a few may leave at once, then one every few seconds, never more
 * than 20 in a minute. What someone is waiting for on the screen (`first`) goes to the head of the
 * line; what only refreshes in the background waits its turn.
 */
type Format = 'text' | 'html';
interface Job { url: string; format: Format; first: boolean; again: boolean; ok: (t: string) => void; no: (e: Error) => void }
const BURST = 5, EVERY = 4200, AT_ONCE = 3;
const line: Job[] = [];
const asked = new Map<string, Promise<string>>();
let ready = BURST, counted = Date.now(), busy = 0, hold = 0, timer = 0;

function next() {
  const now = Date.now();
  ready = Math.min(BURST, ready + (now - counted) / EVERY);
  counted = now;
  window.clearTimeout(timer);
  while (line.length && busy < AT_ONCE && ready >= 1 && now >= hold) {
    ready--; busy++;
    void send(line.shift()!).finally(() => { busy--; next(); });
  }
  if (line.length && busy < AT_ONCE) timer = window.setTimeout(next, Math.max(60, hold - now, (1 - ready) * EVERY));
}

async function send(job: Job) {
  try {
    const res = await fetch(`https://r.jina.ai/${job.url}`, { headers: { Accept: 'application/json', 'X-Return-Format': job.format }, signal: AbortSignal.timeout(40_000) }); // one that never answers would hold its place in the line for good
    // Too many at once after all: everything waits, and this one is asked again.
    if (res.status === 429 && !job.again) { hold = Date.now() + 20_000; ready = 0; line.unshift({ ...job, again: true }); return; }
    if (!res.ok) throw new Error(`The news relay answered ${res.status}.`);
    const body = (await res.json()) as { data?: { text?: string; html?: string } };
    job.ok(body.data?.[job.format] ?? '');
  } catch (e) { job.no(e as Error); }
}

export function relayText(url: string, format: Format = 'text', first = false): Promise<string> {
  // Without a connection it would stand in line for nothing, and whoever asks again once there is one would wait behind it.
  if (!navigator.onLine) return Promise.reject(new Error('No connection'));
  const key = `${format} ${url}`;
  const same = asked.get(key);
  if (same) {
    // Asked for in the background, and now someone is waiting for it: it moves up.
    const i = first ? line.findIndex((j) => j.url === url && j.format === format) : -1;
    if (i > 0) { const [j] = line.splice(i, 1); line.unshift({ ...j, first }); }
    return same;
  }
  const p = new Promise<string>((ok, no) => {
    const job: Job = { url, format, first, again: false, ok, no };
    const at = first ? line.findIndex((j) => !j.first) : -1;
    if (at < 0) line.push(job); else line.splice(at, 0, job);
  });
  asked.set(key, p);
  void p.catch(() => {}).then(() => asked.delete(key));
  next();
  return p;
}

/** The items of an RSS feed (Bing News through the relay): title, article address, date, source. */
export function parseRss(xml: string): { title: string; url: string; date: string; source: string }[] {
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  return [...doc.querySelectorAll('item')].map((it) => {
    const link = it.querySelector('link')?.textContent ?? '';
    // Bing wraps the article address in a redirect; take the real one.
    let url = link;
    try { url = new URL(link).searchParams.get('url') ?? link; } catch { /* keep link */ }
    return {
      title: it.querySelector('title')?.textContent?.trim() ?? '',
      url,
      date: new Date(it.querySelector('pubDate')?.textContent ?? Date.now()).toISOString(),
      source: (it.getElementsByTagName('News:Source')[0]?.textContent ?? (() => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } })()).trim(),
    };
  }).filter((i) => i.title && i.url);
}
