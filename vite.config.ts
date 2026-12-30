/// <reference types="vitest/config" />
import { execSync } from 'node:child_process'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { manifest } from './pwa-manifest.ts'

/** The font files every screen needs at once: body text in three weights and the heading face. Other subsets load on demand. */
const FIRST_PAINT_FONT = /(?:inter-latin-(?:400|500|600)|space-grotesk-latin-700)-normal-[\w-]+\.woff2$/

/** Fetches the first-paint fonts alongside the app code, so text shows in the right face at once instead of swapping after a moment. */
function preloadFirstPaintFonts(): Plugin {
  return {
    name: 'gs-preload-first-paint-fonts',
    transformIndexHtml: {
      order: 'post',
      handler(_html, context) {
        const fontFiles = Object.keys(context.bundle ?? {}).filter((fileName) => FIRST_PAINT_FONT.test(fileName)).sort()
        return fontFiles.map((fileName): HtmlTagDescriptor => ({
          tag: 'link',
          attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${fileName}`, crossorigin: true },
          injectTo: 'head',
        }))
      },
    },
  }
}

/** The build day and commit, shown on the What's new page so a person can tell support which build they run. */
function appVersion(): string {
  let commit = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7)
  try {
    commit ??= execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    // No git here (a source archive, some CI images): the date alone still helps.
  }
  return `${new Date().toISOString().slice(0, 10)} · ${commit || 'dev'}`
}

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(appVersion()) },
  // NEXT_PUBLIC_ is the Vercel Supabase integration's public prefix; secret keys have no public prefix and stay server-side.
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
  plugins: [
    react(),
    tailwindcss(),
    preloadFirstPaintFonts(),
    VitePWA({
      registerType: 'prompt',
      manifest,
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,ico,woff2,json}'],
        // Alphabets none of the app's languages use, and the launch images iOS fetches by itself, stay out of the offline download.
        // The how-to figures stay out too: 300 files that change together made an update too slow to finish on a phone.
        // They are cached as they are used and warmed after launch (src/pwa/warm-figures.ts).
        globIgnores: ['**/*-{cyrillic,cyrillic-ext,greek,greek-ext,vietnamese}-*.woff2', 'apple-splash-*.png', 'exercise-figures/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/exercise-figures/'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'gs-figures', expiration: { maxEntries: 400 } },
          },
        ],
        cleanupOutdatedCaches: true,
        navigateFallback: '/index.html',
        importScripts: ['push-sw.js'],
      },
    }),
  ],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  build: {
    rolldownOptions: {
      output: {
        // Libraries change less often than app code, so their own chunks stay cached across app updates.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/ },
            { name: 'dexie', test: /node_modules[\\/](dexie|dexie-react-hooks)[\\/]/ },
            { name: 'class-names', test: /node_modules[\\/](tailwind-merge|clsx)[\\/]/ },
            // Every language's interface text. Named so the build output says what this large file is.
            { name: 'messages', test: /src[\\/]i18n[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['src/test/setup.ts'],
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '' },
    include: ['src/**/*.test.{ts,tsx}', 'api/**/*.test.ts', 'scripts/**/*.test.ts', 'push-worker/src/**/*.test.ts'],
  },
})
