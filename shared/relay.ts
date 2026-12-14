/**
 * Some sources (Steam news, Bing News RSS) do not allow web pages to read them
 * directly, and this app has no server. Jina Reader (https://jina.ai/reader), a
 * free public service, fetches the address and returns its raw text with browser
 * access allowed. Trade-offs: it is a third party (it sees the addresses asked
 * for, here game titles and Steam app ids), and its free tier allows about 20
 * requests a minute, so requests are spaced out.
 */
const GAP_MS = 3500;
let chain: Promise<unknown> = Promise.resolve();
let last = 0;

export function relayText(url: string, format: 'text' | 'html' = 'text'): Promise<string> {
  const run = chain.then(async () => {
    const wait = last + GAP_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    try {
      const res = await fetch(`https://r.jina.ai/${url}`, {
        headers: { Accept: 'application/json', 'X-Return-Format': format },
      });
      if (!res.ok) throw new Error(`The news relay answered ${res.status}.`);
      const body = (await res.json()) as { data?: { text?: string; html?: string } };
      return body.data?.[format] ?? '';
    } finally {
      last = Date.now();
    }
  });
  chain = run.catch(() => {});
  return run;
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
