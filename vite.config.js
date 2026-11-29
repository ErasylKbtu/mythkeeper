import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const API_ROUTES = [
  { pattern: /^\/api\/creatures\/?$/, file: '/api/creatures/index.js' },
  { pattern: /^\/api\/creatures\/[^/]+\/?$/, file: '/api/creatures/[id].js' },
  { pattern: /^\/api\/meta\/?$/, file: '/api/meta.js' },
];

/** Connect middleware that runs the Vercel function matching the request. */
function apiMiddleware(loadModule) {
  return async (req, res, next) => {
    const pathname = req.url.split('?')[0];
    if (!pathname.startsWith('/api/')) return next();

    const route = API_ROUTES.find((r) => r.pattern.test(pathname));
    if (!route) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Not found' }));
      return;
    }

    try {
      const { default: handler } = await loadModule(route.file);
      await handler(req, res);
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Serves the Vercel functions from api/ locally, so neither `npm run dev` nor
 * `npm run preview` (used to test the PWA build) needs the Vercel CLI.
 * On Vercel itself this plugin is not used.
 */
function localApi() {
  return {
    name: 'mythkeeper-local-api',
    configureServer(server) {
      // ssrLoadModule picks up edits to api/ without a restart.
      server.middlewares.use(apiMiddleware((file) => server.ssrLoadModule(file)));
    },
    configurePreviewServer(server) {
      const root = server.config.root;
      server.middlewares.use(apiMiddleware((file) => import(pathToFileURL(resolve(root, `.${file}`)).href)));
    },
  };
}

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  // Shown in the footer. Every build gets a new timestamp, so a new deploy always
  // produces a new Service Worker and the «Доступна новая версия» prompt.
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __APP_BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  build: {
    // The Firebase SDK (Auth + Firestore with offline cache) alone is ~650 kB.
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // Libraries change rarely: separate files stay cached across our deploys.
        manualChunks: {
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          react: ['react', 'react-dom', 'react-router', 'react-redux', '@reduxjs/toolkit'],
        },
      },
    },
  },
  plugins: [
    react(),
    localApi(),
    VitePWA({
      registerType: 'prompt', // a new version waits until the user presses «Обновить»
      injectRegister: false, // registered by useRegisterSW in UpdatePrompt.jsx
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        id: '/',
        name: 'MythKeeper — заповедник мифических существ',
        short_name: 'MythKeeper',
        description: 'Бестиарий из 111 мифических существ, вольеры и симуляция заповедника.',
        lang: 'ru',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#1f4d3a',
        background_color: '#f7f3ea',
        categories: ['games', 'education', 'entertainment'],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // App shell: every built file is precached, so all pages open offline.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        // Any page URL (/creatures/42, /enclosures…) is answered with the cached index.html.
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Catalog data: try the network first (fresh data), fall back to the
            // last saved response when offline or when the server takes > 3 s.
            urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'mythkeeper-api',
              networkTimeoutSeconds: 3,
              expiration: { maxEntries: 200, maxAgeSeconds: 7 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            // Creature illustrations (stage 10): they never change, so the cache wins.
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'CacheFirst',
            options: {
              cacheName: 'mythkeeper-images',
              expiration: { maxEntries: 200, maxAgeSeconds: 30 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
});
