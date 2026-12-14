// Builds Sort the Multiverse into dist/ (the site root). Typechecking runs once before (npm run build).
// Games, Sports, Health and Organization have their own repositories since December 2026; each
// publishes into its own folder of the same site (see scripts/deploy.mjs).
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
fs.rmSync(path.join(root, 'dist'), { recursive: true, force: true });
execSync('npx vite build --logLevel warn', { cwd: root, stdio: 'inherit', env: { ...process.env, APP: 'magic' } });
console.log('\nBuilt Sort the Multiverse into dist/.');
