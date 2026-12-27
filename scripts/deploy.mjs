// Builds Sort the Multiverse and publishes it to the `gh-pages` branch, which GitHub Pages
// serves at https://godlikegab.github.io/sort-the-multiverse/. Run with: npm run deploy
//
// The same branch also holds the other four apps, each in its own folder (games/, sports/,
// health/, organization/) and one page in play/, published from their own repositories. Those folders are kept as
// they are; everything else on the branch is replaced. Never force-pushed.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const OTHER_APPS = ['games', 'sports', 'health', 'organization', 'play'];
const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const run = (cmd, cwd = root) => execSync(cmd, { cwd, stdio: 'inherit' });
const out = (cmd, cwd = root) => execSync(cmd, { cwd }).toString().trim();

const remote = out('git remote get-url origin');
const name = out('git config user.name');
const email = out('git config user.email');
const version = out('git rev-parse --short HEAD');

const words = process.argv.slice(2);
// Builds and shows what would change, without pushing. npm takes the flag of "npm run deploy --dry-run"
// for itself, so that way of writing it is read from npm.
const dryRun = words.includes('--dry-run') || process.env.npm_config_dry_run === 'true';
const stop = (why) => { console.error(`${why} Nothing was published.`); process.exit(1); };
if (words.some((w) => w !== '--dry-run')) stop(`Not understood: ${words.join(' ')} (only --dry-run is known).`);
if (!dryRun && out('git status --porcelain')) stop('Commit first: what is published must be in the repository.');

run('npm test'); // one that fails stops here: nothing is published
run('npm run build');

for (let attempt = 1; ; attempt++) {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'stm-site-'));
  try {
    run(`git clone -q --depth 1 --branch gh-pages "${remote}" "${site}"`);
    for (const f of fs.readdirSync(site)) {
      if (f === '.git' || OTHER_APPS.includes(f)) continue;
      fs.rmSync(path.join(site, f), { recursive: true, force: true });
    }
    for (const f of fs.readdirSync(dist)) {
      if (OTHER_APPS.includes(f)) continue; // never overwrite another app's folder
      fs.cpSync(path.join(dist, f), path.join(site, f), { recursive: true });
    }
    fs.writeFileSync(path.join(site, '.nojekyll'), ''); // serve the files exactly as built
    run('git add -A', site);
    if (dryRun) { run('git status --short', site); console.log(`Dry run: nothing pushed (${site}).`); break; }
    if (!out('git status --porcelain', site)) { console.log('Nothing changed; already published.'); break; }
    run(`git -c user.name="${name}" -c user.email="${email}" commit -q -m "Publish ${version}"`, site);
    run('git push -q origin gh-pages', site);
    console.log(`Published ${version}. The site updates within a minute or two.`);
    break;
  } catch (e) {
    if (attempt >= 3) throw e; // another app published at the same moment: start again from the new branch
    console.log('The site changed meanwhile; trying again.');
  } finally {
    if (!dryRun) fs.rmSync(site, { recursive: true, force: true });
  }
}
