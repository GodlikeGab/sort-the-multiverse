// Builds every app into dist/: the root app first (dist/), then each app in its folder.
// Typechecking runs once before (npm run build). ROOT_APP picks the root: "hub" (the old
// all-in-one app) until the sections have moved, then "magic".
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const ROOT_APP = process.env.ROOT_APP ?? 'hub';
const apps = [ROOT_APP, 'games', 'sports', 'health', 'organization'];
fs.rmSync(path.join(root, 'dist'), { recursive: true, force: true });
for (const app of apps) {
  console.log(`\n▶ ${app}`);
  execSync('npx vite build --logLevel warn', { cwd: root, stdio: 'inherit', env: { ...process.env, APP: app, ROOT_APP } });
}
console.log(`\nBuilt ${apps.join(', ')} into dist/.`);
