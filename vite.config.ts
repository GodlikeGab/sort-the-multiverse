import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';
import app from './app.config.json';

/** Shown on the Data page, so it is easy to tell which version a phone is running. */
function version() {
  let commit = 'dev';
  try { commit = execSync('git rev-parse --short HEAD').toString().trim(); } catch { /* not a git checkout */ }
  return `${commit} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

/**
 * The app's name lives only in app.config.json. This fills it into index.html
 * (%APP_NAME%, %APP_SHORT_NAME%) and generates manifest.webmanifest from it.
 */
function appIdentity(): Plugin {
  const manifest = () =>
    JSON.stringify(
      {
        name: app.name,
        short_name: app.shortName,
        description: app.description,
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#000000',
        theme_color: '#000000',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      null,
      2,
    );
  return {
    name: 'app-identity',
    transformIndexHtml: (html) =>
      html.replaceAll('%APP_NAME%', app.name).replaceAll('%APP_SHORT_NAME%', app.shortName),
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!(req as { url?: string }).url?.endsWith('/manifest.webmanifest')) return next();
        res.setHeader('Content-Type', 'application/manifest+json');
        res.end(manifest());
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: manifest() });
    },
  };
}

export default defineConfig({
  plugins: [react(), appIdentity()],
  define: { __APP_VERSION__: JSON.stringify(version()) },
  base: './', // works from any address, e.g. https://name.github.io/repo/
  server: { host: true, port: 5173 },
});
