import { detectInstallPlatform } from './install-platform'

const browser = { maxTouchPoints: 0, isStandaloneDisplay: false, isIosStandalone: false }
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'
const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36'
const MAC_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15'

describe('detectInstallPlatform', () => {
  it('reports installed when running standalone', () => {
    expect(detectInstallPlatform({ ...browser, userAgent: ANDROID_UA, isStandaloneDisplay: true })).toBe('installed')
    expect(detectInstallPlatform({ ...browser, userAgent: IPHONE_UA, isIosStandalone: true })).toBe('installed')
  })

  it('detects iPhone and iPad in desktop mode as ios', () => {
    expect(detectInstallPlatform({ ...browser, userAgent: IPHONE_UA })).toBe('ios')
    expect(detectInstallPlatform({ ...browser, userAgent: MAC_UA, maxTouchPoints: 5 })).toBe('ios')
  })

  it('should detect android when the browser is on Android', () => {
    expect(detectInstallPlatform({ ...browser, userAgent: ANDROID_UA })).toBe('android')
  })

  it('should treat desktop Mac as other', () => {
    expect(detectInstallPlatform({ ...browser, userAgent: MAC_UA })).toBe('other')
  })
})
