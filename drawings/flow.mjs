// node drawings/flow.mjs: a strip of the living metal as a picture (apps/magic/iron/flow.webp), for the channels too small to draw anew.
// It is the half of a basin's channel, laid out straight: as both halves are alike, it goes on without a seam.
// Needs Playwright with Chromium, and Python with Pillow for the last step.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const require = createRequire(import.meta.url), root = new URL('..', import.meta.url).pathname, dir = mkdtempSync(join(tmpdir(), 'flow-'));
const src = readFileSync(`${root}apps/magic/molten.ts`, 'utf8').replace(/import (\w+) from '\.\/iron\/.*';/g, "const $1 = '/white.png';").replace('SIDE = 1024', 'SIDE = 2048').replace('Math.min(2, devicePixelRatio || 1)', '1');
writeFileSync(join(dir, 'molten.ts'), src);
writeFileSync(join(dir, 'go.ts'), "import { light } from './molten'; light(document.querySelector('canvas'), { kind: 'basin', pour: [1], still: true });");
require(root + 'node_modules/esbuild').buildSync({ entryPoints: [join(dir, 'go.ts')], bundle: true, format: 'esm', outfile: join(dir, 'go.js') });
execFileSync('python3', ['-c', `from PIL import Image; Image.new('L', (64, 128), 255).save('${dir}/white.png')`]);
const types = { js: 'text/javascript', png: 'image/png' };
const server = createServer((q, r) => { const f = q.url.slice(1); r.setHeader('content-type', types[f.split('.')[1]] ?? 'text/html'); try { r.end(f ? readFileSync(join(dir, f)) : '<canvas style="width:1800px;height:1800px"></canvas><script type="module" src="/go.js"></script>'); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const browser = await require('playwright').chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.goto(`http://localhost:${server.address().port}/`);
await page.waitForFunction(() => { const c = document.querySelector('canvas'); return c.width === 1800 && c.getContext('2d').getImageData(900, 1590, 1, 1).data[3] > 200; }, null, { timeout: 60000 });
writeFileSync(join(dir, 'ring.png'), Buffer.from((await page.evaluate(() => document.querySelector('canvas').toDataURL())).split(',')[1], 'base64'));
await browser.close(); server.close();
execFileSync('python3', ['-c', `
from PIL import Image; import math
a = Image.open('${dir}/ring.png').convert('RGB'); k = 1800 / 224; W, H = 840, 56; o = Image.new('RGB', (W, H)); p = o.load()
for x in range(W):
    t = math.pi * (1 - abs(2 * (x + .5) / W - 1))
    for y in range(H):
        r = (77.6 + 16.8 * (y + .5) / H) * k; p[x, y] = a.getpixel((900 + r * math.sin(t), 900 + r * math.cos(t)))
o.save('${root}apps/magic/iron/flow.webp', quality=84, method=6)`]);
