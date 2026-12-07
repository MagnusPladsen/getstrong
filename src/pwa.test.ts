import { manifest } from '../pwa-manifest'

describe('pwa manifest', () => {
  it('describes a standalone portrait GetStrong app', () => {
    expect(manifest).toMatchObject({
      name: 'GetStrong',
      short_name: 'GetStrong',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#0A0A0A',
      theme_color: '#0A0A0A',
      start_url: '/',
    })
  })

  it('declares 64, 192, 512 and maskable 512 icons', () => {
    expect(manifest.icons).toEqual([
      { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
      { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
      { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ])
  })
})
