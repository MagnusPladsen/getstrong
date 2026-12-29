import { AllAppleDeviceNames, createAppleSplashScreens, defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

const APP_BACKGROUND = '#0A0A0A'
/** Share of the screen left empty around the logo on a launch image. */
const SPLASH_PADDING = 0.55
const IPHONES = AllAppleDeviceNames.filter((name) => name.startsWith('iPhone'))

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: APP_BACKGROUND } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: APP_BACKGROUND } },
    // iPhone launch images (apple-touch-startup-image), linked from index.html. Add a link there when a new screen size appears here.
    appleSplashScreens: createAppleSplashScreens({ padding: SPLASH_PADDING, resizeOptions: { background: APP_BACKGROUND, fit: 'contain' }, png: { compressionLevel: 9, quality: 60 } }, IPHONES),
  },
  images: ['public/icon.svg'],
})
