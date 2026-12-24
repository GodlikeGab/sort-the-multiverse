import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Builds Sort the Multiverse (APP=magic). The other four apps moved to their own repositories in
 * December 2026; SUBAPPS remains so the root service worker leaves their folders alone. Formerly:
 *   APP=health npx vite         dev server for Health (npm run dev:health)
 *   npm run build               builds every app into dist/ (scripts/build.mjs)
 *
 *   magic         apps/magic/   → dist/          (the site root)
 *   games, sports, health, organization   apps/<id>/ → dist/<id>/
 */
type Id = 'magic' | 'games' | 'sports' | 'health' | 'organization';
const APP = (process.env.APP ?? 'magic') as Id;
const ROOT_APP: Id = (process.env.ROOT_APP ?? 'magic') as Id; // which app the site root serves
const SUBAPPS = ['games', 'sports', 'health', 'organization'];

const NAMES: Record<Id, { name: string; short: string; description: string }> = {
  magic: { name: 'Sort the Multiverse', short: 'Multiverse', description: 'Swipe through every card to build a Commander deck' },
  games: { name: 'Games', short: 'Games', description: 'Playing, backlog, wishlist and news' },
  sports: { name: 'Sports', short: 'Sports', description: 'Sharks, Bears and Raptors' },
  health: { name: 'Health', short: 'Health', description: 'Workouts, runs, meals and routine' },
  organization: { name: 'Organization', short: 'Organization', description: 'Calendar and tasks' },
};

/** Shown on the Data page, so it is easy to tell which version a phone is running. */
function version() {
  let commit = 'dev';
  try { commit = execSync('git rev-parse --short HEAD').toString().trim(); } catch { /* not a git checkout */ }
  return `${commit} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

const here = import.meta.dirname;
const srcDir = `apps/${APP}`;
const isRoot = APP === ROOT_APP;
const outDir = isRoot ? 'dist' : SUBAPPS.includes(APP) ? `dist/${APP}` : `dist-${APP}`;
// The icons: icons/<id>/ (favicon.svg, apple-touch-icon.png, icon-192.png, icon-512.png).
const iconDir = path.join(here, 'icons', APP);

/**
 * Each app's identity: its name in index.html (%APP_NAME%, %APP_SHORT_NAME%), its own
 * manifest.webmanifest (so it installs as its own app), its icons and its service worker.
 */
function appIdentity(): Plugin {
  const n = NAMES[APP];
  const manifest = () => JSON.stringify({
    id: `./?app=${APP}`,
    name: n.name, short_name: n.short, description: n.description,
    start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
    background_color: '#000000', theme_color: '#000000',
    icons: [
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ],
  }, null, 2);
  const sw = () => fs.readFileSync(path.join(here, 'shared/sw.js'), 'utf8')
    .replace("'__APP__'", JSON.stringify(APP))
    .replace('__SKIP__', JSON.stringify(isRoot ? SUBAPPS : []));
  const files = () => [
    ['manifest.webmanifest', manifest()],
    ['sw.js', sw()],
    ...fs.readdirSync(iconDir).map((f) => [f, fs.readFileSync(path.join(iconDir, f))] as [string, Buffer]),
  ] as [string, string | Buffer][];
  return {
    name: 'app-identity',
    transformIndexHtml: (html) => html.replaceAll('%APP_NAME%', n.name).replaceAll('%APP_SHORT_NAME%', n.short),
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const f = files().find(([name]) => (req as { url?: string }).url?.split('?')[0].endsWith('/' + name));
        if (!f) return next();
        if (f[0].endsWith('.webmanifest')) res.setHeader('Content-Type', 'application/manifest+json');
        if (f[0].endsWith('.js')) res.setHeader('Content-Type', 'text/javascript');
        if (f[0].endsWith('.svg')) res.setHeader('Content-Type', 'image/svg+xml');
        res.end(f[1]);
      });
    },
    generateBundle() {
      for (const [fileName, source] of files()) this.emitFile({ type: 'asset', fileName, source });
    },
  };
}

export default defineConfig({
  root: path.join(here, srcDir),
  publicDir: false,
  plugins: [react(), appIdentity()],
  define: { __APP_VERSION__: JSON.stringify(version()), __APP_ID__: JSON.stringify(APP), __APP_LOGO__: JSON.stringify(`data:image/svg+xml,${encodeURIComponent(fs.readFileSync(path.join(iconDir, 'favicon.svg'), 'utf8'))}`) },
  base: './', // works from any address, e.g. https://name.github.io/repo/health/
  build: {
    outDir: path.join(here, outDir),
    // The root app's build must not wipe the other apps' folders inside dist/.
    emptyOutDir: false,
  },
  server: { host: true, port: 5173, fs: { allow: [here] } },
  preview: { port: 4173 },
});
