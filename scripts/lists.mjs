/**
 * Brings the lists that lie in the app up to today: the sets and Secret Lair sales (`drops.mjs`), the official
 * Commander decks and the decks for other ways to play (`precons.mjs`).
 *
 *   npm run lists               fetches, compares, and says what is new
 *   npm run lists -- --publish  and commits, pushes and publishes it, when there is something new
 *
 * It runs by itself once a week, with nobody looking, so it is careful: a list that lost something, or that came
 * back empty, is put back as it was and nothing is published. The publish itself runs every test first.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { lost, news } from './compare.mjs';

const root = path.resolve(import.meta.dirname, '..');
const FILES = { wizards: 'apps/magic/wizards.json', precons: 'apps/magic/precons.json', side: 'apps/magic/sidedecks.json' };
const run = (cmd, args) => execFileSync(cmd, args, { cwd: root, stdio: 'inherit' });
const out = (cmd, args) => execFileSync(cmd, args, { cwd: root }).toString().trim();
const read = () => Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, JSON.parse(readFileSync(path.join(root, f), 'utf8'))]));
const back = () => run('git', ['checkout', '-q', '--', ...Object.values(FILES)]);

const publish = process.argv.includes('--publish');
if (out('git', ['status', '--porcelain'])) { console.error('There are changes that are not committed. Nothing was done.'); process.exit(1); }

const dir = mkdtempSync(path.join(tmpdir(), 'lists-'));
try {
  run('git', ['clone', '-q', '--depth', '1', 'https://github.com/taw/magic-preconstructed-decks-data', path.join(dir, 'src')]);
  const src = path.join(dir, 'src', 'decks_v2.json'), was = read();
  run('node', ['--no-warnings', '--experimental-strip-types', 'scripts/drops.mjs', src]);
  run('node', ['--no-warnings', 'scripts/precons.mjs', src]);
  const is = read(), gone = lost(was, is), fresh = news(was, is);
  if (gone.length) {
    back();
    console.error(`Something is missing from the new lists, so the old ones stay:\n  ${gone.join('\n  ')}`);
    process.exitCode = 1;
  } else if (!fresh.length) {
    back(); // only the day it was written is different
    console.log('Nothing new. The lists in the app are up to date.');
  } else {
    console.log(`New:\n  ${fresh.join('\n  ')}`);
    if (publish) {
      // A fresh copy of the repository does not know who commits here: the one who did last.
      for (const [k, f] of [['user.name', '%an'], ['user.email', '%ae']]) run('git', ['config', k, out('git', ['log', '-1', `--format=${f}`])]);
      run('git', ['commit', '-q', '-m', 'Lists up to date: sets, Secret Lair sales, official decks', '--', ...Object.values(FILES)]);
      run('npm', ['test']);
      run('git', ['push', '-q', 'origin', 'HEAD:main']);
      run('npm', ['run', 'deploy']);
    }
  }
} finally { rmSync(dir, { recursive: true, force: true }); }
