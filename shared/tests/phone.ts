/**
 * A stand-in for the phone the app runs on: its storage, its clock, its connection. `phone()` is a
 * new one with nothing on it; `reopen()` closes the app and opens it again, with what was saved.
 */
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { mock } from 'node:test';

declare global {
  function openApp(): { import<T = any>(path: string): Promise<T> };
  function addTest(name: string, run: () => unknown): void;
}
/** One test; `run.mjs` runs them one after the other. */
export const test = (name: string, run: () => unknown) => globalThis.addTest(name, run);

type Answer = (url: string, init: { method?: string; body?: string; headers?: Record<string, string> }) => unknown;

export interface Phone {
  /** A module of the app, always the same copy until the app is opened again. */
  load<T = any>(path: string): Promise<T>;
  reopen(): void;
  /** Sets the clock, in the phone's own time zone ("2027-01-20T09:00"). */
  at(time: string): void;
  /** Lets time pass, with everything the app planned for it. */
  pass(ms: number): Promise<void>;
  /** Waits until nothing is under way: `busy` says whether something is that takes its own time. */
  quiet(): Promise<void>;
  busy: () => boolean;
  online: boolean;
  /** What a website answers: an object (JSON), a Response, or an error to throw. */
  web: Answer;
  /** Every address asked for since the start. */
  asked: string[];
  local: Map<string, string>;
  /** The files handed to the person to keep. */
  files: Blob[];
}

/**
 * What the app planned for later: it waits until the test lets time pass. (Node's own mock clears the
 * wrong timer when it is handed one from an earlier test, which Vite does while it loads the files.)
 */
interface Plan { at: number; every: number; run: () => void; ref(): Plan; unref(): Plan }
const plans = new Set<Plan>();
const real = globalThis.clearTimeout;
const planned = (again: boolean) => (fn: (...a: unknown[]) => void, ms = 0, ...a: unknown[]) => {
  const p: Plan = { at: Date.now() + Math.max(1, ms), every: again ? Math.max(1, ms) : 0, run: () => fn(...a), ref: () => p, unref: () => p };
  plans.add(p);
  return p;
};
const drop = (p: any) => { if (!plans.delete(p)) real(p); };

/** Lets everything that is under way finish. */
export const settle = async (turns = 60) => { for (let i = 0; i < turns; i++) await new Promise((r) => setImmediate(r)); };

export function phone(time = '2027-01-20T09:00'): Phone {
  const local = new Map<string, string>();
  const g = globalThis as any;
  const def = (k: string, value: unknown) => Object.defineProperty(g, k, { value, configurable: true, writable: true });
  mock.timers.reset();
  mock.timers.enable({ apis: ['Date'], now: new Date(time) });
  plans.clear();
  Object.assign(g, { setTimeout: planned(false), setInterval: planned(true), clearTimeout: drop, clearInterval: drop });
  g.indexedDB = new IDBFactory();
  def('localStorage', {
    getItem: (k: string) => local.get(k) ?? null, setItem: (k: string, v: string) => void local.set(k, String(v)), removeItem: (k: string) => void local.delete(k),
  });

  const start = () => {
    const page = new EventTarget() as any;
    for (const k of ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval']) page[k] = (...a: unknown[]) => g[k](...a);
    page.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    def('window', page);
    def('document', Object.assign(new EventTarget(), {
      visibilityState: 'visible', documentElement: { dataset: {}, style: { setProperty() {} }, classList: { add() {}, remove() {} } },
      createElement: () => ({ style: {}, click() {}, setAttribute() {} }), querySelector: () => null,
    }));
    def('location', { hash: '', pathname: '/', search: '', reload() {} });
    return g.openApp();
  };
  let app = start();
  const p: Phone = {
    local, online: true, asked: [], files: [], busy: () => false,
    web: (url) => { throw new TypeError(`Nothing answers at ${url}`); },
    load: (path) => app.import(path),
    reopen() { p.busy = () => false; plans.clear(); app = start(); },
    at: (t) => mock.timers.setTime(new Date(t).getTime()),
    async pass(ms) {
      const end = Date.now() + ms;
      for (;;) { // one after the other: what one starts may plan the next
        const next = [...plans].filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0];
        if (!next) break;
        mock.timers.setTime(Math.max(next.at, Date.now()));
        if (next.every) next.at += next.every; else plans.delete(next);
        next.run();
        await settle(3);
        while (p.busy()) await settle(3);
      }
      mock.timers.setTime(end);
      await p.quiet();
    },
    async quiet() { do await settle(); while (p.busy()); },
  };
  URL.createObjectURL = (b) => { p.files.push(b as Blob); return 'blob:test'; };
  URL.revokeObjectURL = () => {};
  def('navigator', { get onLine() { return p.online; }, userAgent: 'test', language: 'en-CA' });
  def('fetch', async (input: string | URL, init: any = {}) => {
    const url = String(input);
    p.asked.push(url);
    if (!p.online) throw new TypeError('Failed to fetch');
    // A request that is given up ends at once, whatever the website still does.
    const given = init.signal && new Promise((_, no) => init.signal.addEventListener('abort', () => no(init.signal.reason)));
    given?.catch(() => {}); // it may be over by then
    const a = await (given ? Promise.race([p.web(url, init), given]) : p.web(url, init));
    return a instanceof Response ? a : new Response(JSON.stringify(a), { headers: { 'content-type': 'application/json' } });
  });
  return p;
}
