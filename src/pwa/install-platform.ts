export type InstallPlatform = 'installed' | 'ios' | 'android' | 'other'

interface PlatformSignals {
  userAgent: string
  maxTouchPoints: number
  isStandaloneDisplay: boolean
  isIosStandalone: boolean
}

export function detectInstallPlatform(signals: PlatformSignals): InstallPlatform {
  if (signals.isStandaloneDisplay || signals.isIosStandalone) return 'installed'
  const isIphoneOrIpad = /iPhone|iPad|iPod/.test(signals.userAgent)
  const isIpadDesktopMode = /Macintosh/.test(signals.userAgent) && signals.maxTouchPoints > 1
  if (isIphoneOrIpad || isIpadDesktopMode) return 'ios'
  return /Android/.test(signals.userAgent) ? 'android' : 'other'
}

export function readPlatformSignals(): PlatformSignals {
  return {
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    isStandaloneDisplay: window.matchMedia?.('(display-mode: standalone)').matches ?? false,
    isIosStandalone: (navigator as Navigator & { standalone?: boolean }).standalone === true,
  }
}
