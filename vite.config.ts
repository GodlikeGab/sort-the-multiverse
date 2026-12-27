import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Builds Sort the Multiverse (apps/magic/) into dist/. It is published at
 * https://godlikegab.github.io/sort-the-multiverse/ by `npm run deploy`.
 */
const APP = 'magic';
/** Folders of the same site that belong to the other apps (own repositories): this app's service worker leaves them alone. */
const SUBAPPS = ['games', 'sports', 'health', 'organization', 'play'];

const NAMES = { name: 'Sort the Multiverse', short: 'Multiverse', description: 'Swipe through every card to build a Commander deck' };

/** Shown on the Data page, so it is easy to tell which version a phone is running. */
function version() {
  let commit = 'dev';
  try { commit = execSync('git rev-parse --short HEAD').toString().trim(); } catch { /* not a git checkout */ }
  return `${commit} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

const here = import.meta.dirname;
// The icons: icons/<id>/ (favicon.svg, apple-touch-icon.png, icon-192.png, icon-512.png).
const iconDir = path.join(here, 'icons', APP);

/**
 * The app's identity: its name in index.html (%APP_NAME%, %APP_SHORT_NAME%), its own
 * manifest.webmanifest (so it installs as its own app), its icons and its service worker.
 * The manifest id must never change: the installed app on the phone is tied to it.
 */
function appIdentity(): Plugin {
  const n = NAMES;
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
  const sw = (shell: string[]) => fs.readFileSync(path.join(here, 'shared/sw.js'), 'utf8')
    .replace("'__APP__'", JSON.stringify(APP))
    .replace('__SKIP__', JSON.stringify(SUBAPPS))
    .replace('__SHELL__', JSON.stringify(shell));
  const files = (shell: string[] = []) => [
    ['manifest.webmanifest', manifest()],
    ['sw.js', sw(shell)],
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
    // Last, when every script, style and font has its final name: the service worker saves them all.
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const shell = Object.keys(bundle).filter((f) => /\.(js|css|woff2|webp)$/.test(f)).map((f) => `./${f}`);
        for (const [fileName, source] of files(shell)) this.emitFile({ type: 'asset', fileName, source });
      },
    },
  };
}

export default defineConfig({
  root: path.join(here, `apps/${APP}`),
  publicDir: false,
  plugins: [react(), appIdentity()],
  define: { __APP_VERSION__: JSON.stringify(version()), __APP_ID__: JSON.stringify(APP), __APP_LOGO__: JSON.stringify(`data:image/svg+xml,${encodeURIComponent(fs.readFileSync(path.join(iconDir, 'favicon.svg'), 'utf8'))}`) },
  base: './',
  build: { outDir: path.join(here, 'dist'), emptyOutDir: true },
  server: { host: true, port: 5173, fs: { allow: [here] } },
  preview: { port: 4173 },
});
