import type { ManifestOptions } from 'vite-plugin-pwa'

export const manifest: Partial<ManifestOptions> = {
  name: 'GetStrong',
  short_name: 'GetStrong',
  description: 'Free workout tracker that works offline.',
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#0A0A0A',
  theme_color: '#0A0A0A',
  start_url: '/',
  icons: [
    { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
    { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
    { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}
