/** The service worker (sw.js): the app opens without a connection, and what it keeps does not pile up. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setTimeout as later } from 'node:timers'; // the clock on the wall: a phone's (phone.ts) stands still
import { phone, settle, test } from './phone';

const HOME = 'https://x.test/app/';
/** The worker of one version of the app, with the caches it finds and the server's answers. */
function worker(shell: string[], stores: Map<string, Map<string, Response>>, web: (url: string) => Response | Promise<Response>) {
  const on: Record<string, (e: any) => void> = {};
  const key = (r: any) => new URL(typeof r === 'string' ? r : r.url, HOME).href;
  const open = async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name)!;
    const c = {
      match: async (r: any) => m.get(key(r))?.clone(), put: async (r: any, a: Response) => void m.set(key(r), a), delete: async (r: any) => m.delete(key(r)),
      keys: async () => [...m.keys()].map((url) => ({ url })),
      add: async (r: any) => { const a = await web(key(r)); if (!a.ok) throw new TypeError('not ok'); m.set(key(r), a); },
      addAll: async (rs: any[]) => { for (const r of rs) await c.add(r); },
    };
    return c;
  };
  const caches = { open, keys: async () => [...stores.keys()], delete: async (k: string) => stores.delete(k), match: async (r: any) => { for (const m of stores.values()) { const a = m.get(key(r)); if (a) return a.clone(); } } };
  const self = { registration: { scope: HOME }, location: new URL(HOME), navigator: { onLine: true }, clients: { claim: async () => {} }, skipWaiting() {}, addEventListener: (k: string, f: (e: any) => void) => { on[k] = f; } };
  class Req { url: string; constructor(u: string) { this.url = key(u); } }
  const code = fs.readFileSync('shared/sw.js', 'utf8').replace("'__APP__'", '"x"').replace('__SKIP__', '[]').replace('__SHELL__', JSON.stringify(shell)).replace(/PATIENCE = \d+/, 'PATIENCE = 40');
  new Function('self', 'caches', 'fetch', 'Request', 'setTimeout', code)(self, caches, async (r: any) => web(key(r)), Req, later);
  const run = async (k: string, e: any = {}) => { const all: Promise<unknown>[] = []; on[k]({ ...e, waitUntil: (p: Promise<unknown>) => all.push(p) }); await Promise.all(all); };
  const ask = async (url: string, more: object = {}) => { let a: Promise<Response> | undefined; on.fetch({ request: { url: key(url), method: 'GET', mode: 'cors', destination: '', ...more }, respondWith: (p: Promise<Response>) => { a = Promise.resolve(p); }, waitUntil: () => {} }); const r = await a; await settle(3); return r; };
  return { run, ask, open };
}
const file = (text: string) => new Response(text);

test('the app opens without a connection, and a server in trouble never replaces the saved page', async () => {
  const stores = new Map<string, Map<string, Response>>();
  let web: (u: string) => Response = (u) => file(`first ${new URL(u).pathname}`);
  const w = worker(['./assets/a-1.js', './assets/pic-1.webp'], stores, (u) => web(u));
  await w.run('install'); await w.run('activate');
  web = () => { throw new TypeError('no connection'); };
  assert.equal(await (await w.ask('./', { mode: 'navigate' }))!.text(), 'first /app/');
  assert.equal(await (await w.ask('./assets/pic-1.webp'))!.text(), 'first /app/assets/pic-1.webp');
  web = () => new Response('sorry', { status: 503 });
  assert.equal(await (await w.ask('./', { mode: 'navigate' }))!.text(), 'first /app/');
  web = () => { throw new TypeError('no connection'); };
  assert.equal(await (await w.ask('./', { mode: 'navigate' }))!.text(), 'first /app/');
  web = () => file('second');
  assert.equal(await (await w.ask('./', { mode: 'navigate' }))!.text(), 'second');
});

test('on a line that hangs the app opens with what it has, and keeps the newest page when it comes after all', async () => {
  const stores = new Map<string, Map<string, Response>>();
  let web: (u: string) => Response | Promise<Response> = () => file('first');
  const w = worker([], stores, (u) => web(u)), slow = (ms: number, text: string) => new Promise<Response>((ok) => { later(() => ok(file(text)), ms); });
  await w.run('install');
  const page = async () => { const t = performance.now(), a = await Promise.race([w.ask('./', { mode: 'navigate' }), new Promise<null>((ok) => { later(() => ok(null), 1000); })]); return [a ? await a.text() : 'still black after a second', performance.now() - t < 700] as const; };
  web = () => new Promise(() => {}); // one bar: no answer, and no error either
  assert.deepEqual(await page(), ['first', true]);
  web = () => slow(10, 'second'); // a slow line is waited for
  assert.deepEqual(await page(), ['second', true]);
  web = () => slow(120, 'third'); // too slow: the last one now, this one the next time
  assert.deepEqual(await page(), ['second', true]);
  await new Promise((ok) => { later(ok, 200); });
  web = () => new Promise(() => {});
  assert.deepEqual(await page(), ['third', true]);
  // Opened for the first time on such a line there is nothing to show: it goes on waiting.
  const first = worker([], new Map(), () => slow(150, 'at last'));
  assert.equal(await (await first.ask('./', { mode: 'navigate' }))!.text(), 'at last');
});

test('files of older versions go two weeks after they were replaced, pictures and letters too; the newest stay', async () => {
  const p = phone('2027-01-01T09:00'), stores = new Map<string, Map<string, Response>>(), web = (u: string) => file(u);
  const names = () => [...stores.get('stm-shell-x-v5')!.keys()].filter((u) => u.includes('/assets/')).map((u) => u.split('/').pop()).sort();
  const update = async (day: string, ...shell: string[]) => { p.at(`2027-${day}T09:00`); const w = worker(shell.map((n) => `./assets/${n}`), stores, web); await w.run('install'); await w.run('activate'); };
  await update('01-01', 'a-1.js', 'a-1.css', 'pic-1.webp', 'type-1.woff2', 'pic-2.webp');
  // Three weeks with the same version: a page still open may need its files today, old as they are.
  await update('01-22', 'pic-2.webp', 'a-2.js');
  assert.deepEqual(names(), ['a-1.css', 'a-1.js', 'a-2.js', 'pic-1.webp', 'pic-2.webp', 'type-1.woff2']);
  await update('02-02', 'pic-2.webp', 'a-3.js');
  assert.deepEqual(names(), ['a-1.css', 'a-1.js', 'a-2.js', 'a-3.js', 'pic-1.webp', 'pic-2.webp', 'type-1.woff2']);
  await update('02-06', 'pic-2.webp', 'a-4.js');
  assert.deepEqual(names(), ['a-2.js', 'a-3.js', 'a-4.js', 'pic-2.webp']);
});

const page = (...names: string[]) => file(`<html><head>${names.map((n) => (n.endsWith('.css') ? `<link rel="stylesheet" crossorigin href="./assets/${n}">` : `<script type="module" crossorigin src="./assets/${n}"></script>`)).join('')}</head></html>`);
const wait = (ms: number) => new Promise((ok) => { later(ok, ms); });
const none = () => { throw new TypeError('no connection'); };

test('a newer version opens once all it needs is here, and until then the one before it does', async () => {
  let web: (u: string) => Response | Promise<Response> = (u) => (u === HOME ? page('a-1.js', 'a-1.css') : file('of the first'));
  const w = worker(['./assets/a-1.js', './assets/a-1.css'], new Map(), (u) => web(u)), open = async () => (await w.ask('./', { mode: 'navigate' }))!.text();
  await w.run('install');
  // The line gives its page and then breaks: with that page alone the screen would stay black, now and where there is no connection.
  web = (u) => (u === HOME ? page('b-2.js', 'b-2.css') : none());
  assert.match(await open(), /a-1\.js/);
  web = none;
  assert.match(await open(), /a-1\.js/);
  assert.equal(await (await w.ask('./assets/a-1.js'))!.text(), 'of the first');
  // Its script is slow: the one before it opens meanwhile, and the new one the next time.
  const got: string[] = [];
  web = (u) => { if (u === HOME) return page('b-2.js', 'b-2.css'); got.push(u.split('/').pop()!); return new Promise((ok) => { later(() => ok(file('of the second')), 90); }); };
  assert.match(await open(), /a-1\.js/);
  await wait(150);
  assert.match(await open(), /b-2\.js/);
  web = none;
  assert.match(await open(), /b-2\.js/);
  assert.equal(await (await w.ask('./assets/b-2.css'))!.text(), 'of the second');
  assert.deepEqual(got.sort(), ['b-2.css', 'b-2.js']); // each was fetched once
  // On a good line it opens at once.
  web = (u) => (u === HOME ? page('c-3.js') : file('of the third'));
  assert.match(await open(), /c-3\.js/);
});

test('a version that cannot be had whole is not installed, and the one before it goes on', async () => {
  const stores = new Map<string, Map<string, Response>>();
  const first = worker(['./assets/a-1.js'], stores, (u) => (u === HOME ? page('a-1.js') : file('of the first')));
  await first.run('install');
  const second = worker(['./assets/b-2.js'], stores, (u) => (u === HOME ? page('b-2.js') : u.endsWith('b-2.js') ? none() : file('icon')));
  await assert.rejects(second.run('install'));
  assert.match(await (await stores.get('stm-shell-x-v5')!.get(HOME))!.clone().text(), /a-1\.js/);
});

test('only the app’s own page is answered with the app', async () => {
  let web: (u: string) => Response = (u) => file(`from ${new URL(u).pathname}`);
  const w = worker([], new Map(), (u) => web(u));
  await w.run('install');
  assert.equal(await w.ask('./notes.pdf', { mode: 'navigate' }), undefined); // the browser goes there itself
  assert.equal(await (await w.ask('./index.html?app=x', { mode: 'navigate' }))!.text(), 'from /app/index.html');
  web = none;
  assert.equal(await (await w.ask('./?app=x', { mode: 'navigate' }))!.text(), 'from /app/index.html'); // the same page by its other name
});
