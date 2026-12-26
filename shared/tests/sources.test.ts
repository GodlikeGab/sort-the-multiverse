/** Reads the sources themselves: what a build does not notice and a person only finds by tapping it. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { matchPath } from 'react-router-dom';
import { PATHS } from '../decor';
import { test } from './phone';

const { APP_ID, APPS, DB_NAME, GIST_FILE, lsKey } = await openApp().import('/shared/app.ts');
const root = process.cwd();
const walk = (dir: string): string[] => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((f) => (
  f.isDirectory() ? (f.name === 'tests' ? [] : walk(`${dir}/${f.name}`)) : [`${dir}/${f.name}`]));
const files = [...walk('apps'), ...walk('shared')];
/** The code without its comments, line for line. */
const code = (f: string) => fs.readFileSync(path.join(root, f), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ''))
  .replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const sources = files.filter((f) => /\.tsx?$/.test(f)).map((f) => ({ f, s: code(f) }));
const styles = files.filter((f) => f.endsWith('.css')).map((f) => ({ f, s: code(f) }));
/** Each find with its place, for a message that says where to look. */
const find = (list: { f: string; s: string }[], re: RegExp) => list.flatMap(({ f, s }) => [...s.matchAll(re)].map((m) => ({ at: `${f}:${s.slice(0, m.index).split('\n').length}`, m })));

test('every icon that is named exists', () => {
  const named = [
    ...find(sources.filter((x) => x.f !== 'shared/decor.ts'), /\b(?:data-ico|ico)=(?:"([^"]*)"|\{([^}]*)\})/g).flatMap(({ at, m }) => (m[1] ?? [...m[2].matchAll(/'([\w-]+)'/g)].map((x) => x[1]).join(' ')).split(' ').map((n) => ({ at, n }))),
    ...find(sources, /\bico: '([\w-]+)'/g).map(({ at, m }) => ({ at, n: m[1] })),
  ].filter((x) => x.n);
  assert.ok(named.length > 20);
  assert.deepEqual(named.filter((x) => !PATHS[x.n]), []);
});

test('every link inside the app leads to one of its pages, at its own address', () => {
  const routes = sources.filter(({ f }) => /routes\.tsx$|AppFrame\.tsx$/.test(f)).map((x) => x.s).join('\n');
  const pages = [...routes.matchAll(/path="([^"]+)" element=\{<(\w+)/g)].filter((m) => m[2] !== 'Navigate' && m[1] !== '*').map((m) => m[1]);
  assert.ok(pages.length > 6);
  const links = find(sources.filter((x) => !x.f.endsWith('routes.tsx')), /['"`](\/(?:data|magic|health|games|sports)(?:\/(?:[\w-]|\$\{[^}]*\})+)*)(?=[?'"`])/g)
    .map(({ at, m }) => ({ at, to: m[1].replace(/\$\{[^}]*\}/g, 'x') }));
  assert.ok(links.length > 10);
  assert.deepEqual(links.filter((l) => !pages.some((p) => matchPath(p, l.to))), []);
});

test('everything the owner makes is in the backup', () => {
  const own = APPS.find((a: { id: string }) => a.id === APP_ID).collections as string[];
  const used = [
    ...find(sources.filter((x) => x.f !== 'shared/store.ts'), /(?<![.\w])(?:list|get|put|putMany|change|remove|useCollection|useDoc|tidyCache)(?:<[^(]*>)?\('([a-z][\w:]+)'/g),
    ...find(sources, /\bconst \w*COL = '([\w:]+)'/g),
  ].map(({ at, m }) => ({ at, col: m[1] }));
  assert.ok(used.length > 0);
  assert.deepEqual(used.filter((u) => !own.includes(u.col)), []);
  // Lists of things set aside stay in the backup too: what was written down once is not lost.
  const always: Record<string, string[]> = {
    magic: ['mtggames'], games: ['games', 'setup', 'gamesettings'], sports: ['sportsettings', 'parlays'],
    health: ['exercises', 'templates', 'workouts', 'runs', 'runsettings', 'healthsettings', 'routine', 'routineDays', 'food', 'mealweeks', 'mealprefs', 'foodplan', 'shopweeks', 'weights'],
  };
  for (const [app, cols] of Object.entries(always)) {
    const has = APPS.find((a: { id: string }) => a.id === app).collections;
    assert.deepEqual(cols.filter((c) => !has.includes(c)), [], app);
  }
});

test('the names an installed app and its data depend on are the ones they always were', () => {
  const first = APP_ID === 'magic';
  assert.equal(DB_NAME, first ? 'sort-the-multiverse' : `stm-${APP_ID}`);
  assert.equal(lsKey('x'), first ? 'stm.x' : `stm.${APP_ID}.x`);
  assert.equal(GIST_FILE, first ? 'sort-the-multiverse-backup.txt' : `stm-${APP_ID}-backup.txt`);
  const config = fs.readFileSync(path.join(root, 'vite.config.ts'), 'utf8');
  assert.match(config, new RegExp(`APP(?:: \\w+)? = '${APP_ID}'`));
  assert.match(config, /id: `\.\/\?app=\$\{APP\}`/);
  assert.match(config, /start_url: '\.\/', scope: '\.\/'/);
});

test('what is shown keeps to the look', () => {
  // (Letters painted on a playing field, `.g-…`, are capitals as they are there.)
  assert.deepEqual(find(styles, /^(?!\.g-).*(?:tabular-nums|text-transform:\s*uppercase)/gm).map((x) => x.at), []);
  // The font has no ticks, crosses, stars or arrows: the phone would draw its own.
  assert.deepEqual(find(sources, /[\u2190-\u21ff\u2300-\u23ff\u25a0-\u27bf\u2900-\u297f\u2b00-\u2bff]/g).map((x) => `${x.at} ${x.m[0]}`), []);
  // Curly apostrophes in everything shown.
  assert.deepEqual(find(sources, /[a-z}]'(?:s|t|re|ll|ve|d|m)\b(?!['")\]:,?])/g).map((x) => x.at), []);
});

test('a day is the one on the wall', () => {
  assert.deepEqual(find(sources, /toISOString\(\)\.(?:slice|substring|split)/g).map((x) => x.at), []);
});
