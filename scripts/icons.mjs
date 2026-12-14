// Makes each app's home-screen icons from the logos the all-in-one app already uses
// (shared/logos.tsx, owner choice): the logo on true black, like the hub's own icon.
// Writes icons/<app>/favicon.svg, apple-touch-icon.png (180), icon-192.png and icon-512.png.
// Run with: node scripts/icons.mjs   (Playwright's browser turns the SVG into PNG)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(import.meta.dirname, '..');

// Render the React logos to plain SVG markup.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'icons-'));
const entry = path.join(tmp, 'entry.tsx');
fs.writeFileSync(entry, `
import { renderToStaticMarkup } from 'react-dom/server';
import { SectionLogo } from ${JSON.stringify(path.join(root, 'shared/logos.tsx'))};
const ids = { magic: 'magic', games: 'games', sports: 'sports', health: 'health', organization: 'calendar' } as const;
export const marks = Object.fromEntries(Object.entries(ids).map(([app, id]) => [app, renderToStaticMarkup(<SectionLogo id={id} size={64} />)]));
`);
const out = path.join(tmp, 'entry.cjs');
await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', outfile: out, jsx: 'automatic', nodePaths: [path.join(root, 'node_modules')], logLevel: 'error' });
const { marks } = require(out);

// The logo's inner drawing, centred on black at the size the hub icon uses.
const svg = (mark) => {
  const inner = mark.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#000"/><g transform="translate(6.4 6.4) scale(0.8)">${inner}</g></svg>`;
};

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [app, mark] of Object.entries(marks)) {
  const dir = path.join(root, 'icons', app);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'favicon.svg'), svg(mark));
  for (const [file, size] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:#000">${svg(mark).replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await page.screenshot({ path: path.join(dir, file), clip: { x: 0, y: 0, width: size, height: size } });
  }
}
if (process.env.SHEET) {
  const all = ['hub', ...Object.keys(marks)];
  await page.setViewportSize({ width: all.length * 200 + 40, height: 240 });
  await page.setContent(`<html><body style="margin:0;background:#222;display:flex;gap:20px;padding:20px">${all.map((a) => `<img src="data:image/png;base64,${fs.readFileSync(path.join(root, 'icons', a, 'apple-touch-icon.png')).toString('base64')}" style="width:180px;height:180px;border-radius:40px">`).join('')}</body></html>`);
  await page.screenshot({ path: process.env.SHEET });
}
await browser.close();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('Icons written.');
