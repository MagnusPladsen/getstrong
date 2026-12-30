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

/** The files with the Norwegian and Polish interface text: `messages-nb-<hash>.js` and `messages-pl-<hash>.js`. */
const LANGUAGE_CHUNK = /^assets\/messages-(nb|pl)-[\w-]+\.js$/

/**
 * Only the language in use is fetched (src/i18n/translate.ts), and the app code is what asks for it. This small
 * script in the page asks at once instead, so on a first visit the language arrives alongside the app code and
 * not after it. It picks the language the way src/i18n/locale-store.ts does; a wrong guess only costs one unused download.
 */
function preloadActiveLanguage(): Plugin {
  return {
    name: 'gs-preload-active-language',
    transformIndexHtml: {
      order: 'post',
      handler(html, context) {
        const files: Record<string, string> = {}
        for (const fileName of Object.keys(context.bundle ?? {})) {
          const locale = LANGUAGE_CHUNK.exec(fileName)?.[1]
          if (locale) files[locale] = `/${fileName}`
        }
        if (Object.keys(files).length === 0) return html
        const script = `try{var l=localStorage.getItem('gs-language');if(l!=='en'&&l!=='nb'&&l!=='pl'){l='en';var n=navigator.languages||[navigator.language];for(var i=0;i<n.length;i++){var b=String(n[i]).toLowerCase().split('-')[0];if(b==='no'||b==='nn')b='nb';if(b==='en'||b==='nb'||b==='pl'){l=b;break}}}var f=${JSON.stringify(files)}[l];if(f){var k=document.createElement('link');k.rel='modulepreload';k.fetchPriority='high';k.href=f;document.head.appendChild(k)}}catch(e){}`
        // Right after the charset line, ahead of the app's own files, so the browser queues the language with them and not behind them.
        return html.replace(/<meta charset="UTF-8" ?\/?>/i, (charset) => `${charset}\n    <script>${script}</script>`)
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
    preloadActiveLanguage(),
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
            // Two sets of about 170; room for the old drawings too until the warm-up has dropped them after an update.
            options: { cacheName: 'gs-figures', expiration: { maxEntries: 800 } },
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
            // The interface text, named so the build output says what these large files are. English is the fallback
            // and loads with the app; Norwegian and Polish are fetched only when in use (src/i18n/translate.ts).
            { name: 'messages-nb', test: /src[\\/]i18n[\\/]messages[\\/]nb[\\/]/ },
            { name: 'messages-pl', test: /src[\\/]i18n[\\/]messages[\\/]pl[\\/]/ },
            { name: 'messages', test: /src[\\/]i18n[\\/](?!messages[\\/](?:nb|pl)[\\/])/ },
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
