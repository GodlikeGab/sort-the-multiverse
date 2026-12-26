/**
 * Runs the tests of the shared layer and of this app: `npm test` (all) or `npm test -- backup` (the
 * files whose name holds that word). They also run before every publish (scripts/deploy.mjs).
 *
 * The app's own code is loaded through Vite, just as it is built, onto a stand-in for a phone
 * (phone.ts) with a real database in memory. Nothing goes over the network.
 */
import fs from 'node:fs';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { createServer, createServerModuleRunner } from 'vite';

process.env.TZ = 'America/New_York'; // five hours behind UTC in winter: a day's own date shows its faults here
const root = path.resolve(import.meta.dirname, '../..');
const server = await createServer({
  root, logLevel: 'error', appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

/** A fresh copy of the app's modules, as when the app is opened again. */
globalThis.openApp = () => createServerModuleRunner(server.environments.ssr, { hmr: false });

const word = process.argv[2] ?? '';
const folders = ['shared/tests', ...fs.readdirSync(path.join(root, 'apps')).map((a) => `apps/${a}/tests`)];
const files = folders.filter((d) => fs.existsSync(path.join(root, d)))
  .flatMap((d) => fs.readdirSync(path.join(root, d)).filter((f) => f.endsWith('.test.ts') && f.includes(word)).map((f) => `/${d}/${f}`));
const runner = globalThis.openApp();
// All files are read before the first test runs: nothing loads under a test, and none is missed.
const found = [];
globalThis.addTest = (name, run) => found.at(-1).tests.push([name, run]);
for (const f of files) { found.push({ f, tests: [] }); await runner.import(f); }
if (!found.some((x) => x.tests.length)) throw new Error(`No tests found${word && ` for "${word}"`}.`);
for (const { f, tests } of found) describe(f.slice(1), () => { for (const [name, run] of tests) it(name, run); });
