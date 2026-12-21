import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// base relative : l'application marche dans n'importe quel dossier d'un hébergement statique
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Programme Sport', short_name: 'Sport', lang: 'fr', display: 'standalone', orientation: 'portrait',
        background_color: '#070B1A', theme_color: '#070B1A', start_url: '.',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,glb,webp,woff2}'],
        globIgnores: ['pose/**'],
        maximumFileSizeToCacheInBytes: 6_000_000,
        // détection du corps : 20 Mo, gardés en cache à la première analyse seulement
        runtimeCaching: [{ urlPattern: /\/pose\//, handler: 'CacheFirst', options: { cacheName: 'pose', expiration: { maxEntries: 8 } } },
          // vidéos de secours des exercices : gardées à la première lecture
          { urlPattern: /\/vid\//, handler: 'CacheFirst', options: { cacheName: 'vid', expiration: { maxEntries: 60 }, rangeRequests: true, cacheableResponse: { statuses: [200] } } }],
      },
    }),
  ],
  build: { chunkSizeWarningLimit: 1200 },
});
