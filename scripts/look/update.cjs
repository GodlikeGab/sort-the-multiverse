// An update as the installed app goes through it: a newer version whose files break off, no server at all, then the update whole.
// It must never open black, and must open whole without a server each time.
// First: npm run build. Then: node scripts/look/update.cjs (it serves dist itself; nothing is asked of the internet)
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const DIST = process.env.DIST ?? path.join(__dirname, '../../dist'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png' };
const first = fs.readFileSync(`${DIST}/index.html`, 'utf8').match(/assets\/(index-[\w-]+\.js)/)[1], second = first.replace(/index-.{4}/, 'index-NEW2');
let newer = false, broken = false, off = false, asked = [];
const server = http.createServer((q, a) => {
  if (off) return q.socket.destroy();
  const f = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/app\//, '') || 'index.html'; asked.push(f);
  if (newer && broken && f.endsWith('.js') && f !== 'sw.js') return q.socket.destroy();
  let body; try { if (newer && f === `assets/${first}`) throw 0; body = fs.readFileSync(path.join(DIST, newer ? f.replace(second, first) : f)); } catch { a.writeHead(404); return a.end(); }
  if (newer && /^(index\.html|sw\.js)$/.test(f)) body = body.toString().replaceAll(first, second).replace('<title>Sort the Multiverse</title>', '<title>Sort the Multiverse 2</title>');
  a.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }); a.end(body); // as GitHub's pages
});
(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const b = await chromium.launch(), x = await b.newContext({ viewport: { width: 390, height: 844 } }); let p = await x.newPage(), faults = 0;
  await x.route(/^https:/, (r) => r.abort());
  const open = async (what, title) => {
    await p.close(); p = await x.newPage(); const t = Date.now();
    await p.goto(`http://localhost:${server.address().port}/app/#/magic/projects`, { waitUntil: 'commit', timeout: 20000 }).catch(() => {}); await p.waitForSelector('.dock', { timeout: 6000 }).catch(() => {});
    const s = await p.evaluate(() => (document.querySelector('.dock') ? document.title : 'black')).catch(() => 'nothing'), ok = s === title; if (!ok) faults++;
    console.log(ok ? 'ok   ' : 'FAULT', what, '-', s, `(${Date.now() - t} ms)`); await p.waitForTimeout(2500);
  };
  await open('opened for the first time', 'Sort the Multiverse'); await p.waitForTimeout(6000);
  off = true; await open('no server', 'Sort the Multiverse'); off = false;
  newer = broken = true; await open('a newer version that breaks off', 'Sort the Multiverse'); off = true; await open('and then no server', 'Sort the Multiverse'); off = broken = false;
  asked = []; await open('the newer version, whole', 'Sort the Multiverse 2'); const n = asked.filter((f) => f.includes(second)).length; if (n !== 1) faults++; console.log(n === 1 ? 'ok   ' : 'FAULT', `its script came ${n} times`);
  off = true; await open('and then no server', 'Sort the Multiverse 2');
  console.log(faults, 'faults'); await b.close(); server.close(); process.exit(faults ? 1 : 0);
})();
