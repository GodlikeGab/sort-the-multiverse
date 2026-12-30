/** Pages that arrive after the app has opened (later.tsx), and what happens when one does not. */
import assert from 'node:assert/strict';
import { createElement as h, Suspense } from 'react';
import { renderToString } from 'react-dom/server';
import { phone, settle, test } from './phone';

/** An app of an older version that asks for a file: how often it loads itself anew. */
async function open(server: (url: string) => Response) {
  const p = phone(), kept = new Map<string, string>();
  let loads = 0;
  Object.assign(location, { reload: () => { loads++; } });
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) } });
  Object.assign(document, { querySelector: () => ({ src: 'https://x.test/app/assets/index-1.js' }) });
  p.web = server;
  const { initStale, later } = await p.load('/shared/later.tsx');
  initStale();
  const fail = async () => { window.dispatchEvent(new Event('vite:preloadError')); await settle(5); };
  return { p, later, fail, loads: () => loads };
}
const gone = () => new Response('', { status: 404 }), there = () => new Response('');

test('a page fetched ahead that does not come loads the app anew only when its version is gone', async () => {
  const a = await open(there);
  await a.fail();
  assert.equal(a.loads(), 0); // the line broke: nobody waits for it
  const b = await open(gone);
  await b.fail();
  assert.equal(b.loads(), 1);
  await b.fail();
  assert.equal(b.loads(), 1); // once, not for ever
  const c = await open(gone);
  c.p.online = false;
  await c.fail();
  assert.equal(c.loads(), 0); // without a connection nothing is gone
});

test('a page that was opened and does not come loads the app anew at once, and is asked for again the next time', async () => {
  const a = await open(there);
  let asked = 0, no = (_: Error) => {};
  const Page = a.later(() => { asked++; return asked === 1 ? new Promise((_ok, fail) => { no = fail; }) : Promise.resolve(() => 'here'); });
  const show = () => renderToString(h(Suspense, { fallback: 'on its way' }, h(Page)));
  assert.match(show(), /on its way/);
  await a.fail();
  assert.equal(a.loads(), 1);
  no(new Error('did not come'));
  await settle(5);
  show(); // React draws it once more by itself: that says that it did not open, and asks for nothing
  await settle(5);
  assert.equal(asked, 1);
  await a.p.pass(5000);
  show(); // opened again
  await settle(5);
  assert.equal(asked, 2);
  assert.match(show(), /here/);
});
