// Sculpts drawn things into pictures (see README.md here).
//   node shared/clay/make.mjs <module.ts> <export> <out folder> [key ...]
// The module holds layers made with shared/drawn.tsx's kit: { key: [[colour, path, 1?], ...] }.
import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [file, name, out, ...only] = process.argv.slice(2);
if (!out) { console.error('node shared/clay/make.mjs <module.ts> <export> <out folder> [key ...]'); process.exit(1); }
const res = await build({ stdin: { contents: `import { ${name} as all } from ${JSON.stringify(path.resolve(file))}; globalThis.__layers = all;`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'iife', jsx: 'automatic' });
(0, eval)(res.outputFiles[0].text);
const all = Object.fromEntries(Object.entries(globalThis.__layers).filter(([k]) => !only.length || only.includes(k)));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clay-'));
fs.writeFileSync(path.join(dir, 'layers.json'), JSON.stringify(all));
const py = process.env.PYTHON ?? 'python3';
const done = spawnSync(py, [path.join(path.dirname(fileURLToPath(import.meta.url)), 'clay.py'), path.join(dir, 'layers.json'), out], { stdio: 'inherit' });
fs.rmSync(dir, { recursive: true });
process.exit(done.status ?? 1);
