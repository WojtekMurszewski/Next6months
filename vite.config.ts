import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// Date logic depends on local time, so tests run in a zone with DST changes.
process.env.TZ ??= 'Europe/Warsaw';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // A new version is downloaded in the background and takes over at the next start, see src/update.ts,
      // so it never reloads the page while something is being written.
      registerType: 'prompt',
      injectRegister: 'script-defer',
      manifest: {
        id: '/',
        name: 'Next6months',
        short_name: 'Next6months',
        description: 'Cele roczne, miesięczne i tygodniowe, nawyki i notatki.',
        lang: 'pl',
        start_url: '/',
        display: 'standalone',
        background_color: '#000000',
        theme_color: '#000000',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2,webp}'],
        clientsClaim: true,
        // Addresses reserved by Firebase, e.g. for signing in.
        navigateFallbackDenylist: [/^\/__\//],
      },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        // Libraries change rarely: apart from the app, an update does not download them again.
        codeSplitting: {
          groups: [
            { name: 'firebase', test: /node_modules[\\/]@?firebase[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
  test: { include: ['src/**/*.test.ts'] },
});
