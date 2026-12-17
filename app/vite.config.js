import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      workbox: { maximumFileSizeToCacheInBytes: 4 * 1024 * 1024 },
      registerType: 'autoUpdate',

      manifest: {
        lang: 'es-CL',
        name: 'Finanzas del Hogar',
        short_name: 'Finanzas',

        description:
          'Control sencillo de ingresos, gastos y planificación del hogar.',

        theme_color: '#004332',
        background_color: '#ffffff',

        display: 'standalone',

        start_url: '/',

        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
})