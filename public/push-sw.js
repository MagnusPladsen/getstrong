const REST_TEXT = {
  en: { title: 'Time for your next set', body: 'Your break is over.' },
  nb: { title: 'Tid for neste sett', body: 'Pausen er ferdig.' },
  pl: { title: 'Czas na następną serię', body: 'Przerwa się skończyła.' },
}
const LOCALE_CACHE = 'gs-preferences'
const LOCALE_PATH = '/__gs-locale'

/** The app stores its language here, since a service worker cannot read localStorage. */
async function readLocale() {
  try {
    const response = await (await caches.open(LOCALE_CACHE)).match(LOCALE_PATH)
    const locale = response ? await response.text() : 'en'
    return locale in REST_TEXT ? locale : 'en'
  } catch {
    return 'en'
  }
}

async function restNotification() {
  const text = REST_TEXT[await readLocale()]
  return {
    title: text.title,
    options: { body: text.body, tag: 'rest-timer', renotify: true, vibrate: [200, 100, 200], data: { url: '/workout' } },
  }
}

/** Friend notifications carry encrypted JSON (already in the device language); an empty push is the rest timer. */
async function readNotification(event) {
  try {
    const message = event.data ? event.data.json() : null
    if (message && typeof message.title === 'string' && typeof message.url === 'string' && message.url.startsWith('/')) {
      return { title: message.title, options: { body: message.body || undefined, tag: message.tag, data: { url: message.url } } }
    }
  } catch {
    // Not JSON: fall back to the rest alert.
  }
  return restNotification()
}

self.addEventListener('push', (event) => {
  event.waitUntil(
    readNotification(event).then(({ title, options }) =>
      self.registration.showNotification(title, { icon: '/pwa-192x192.png', badge: '/pwa-64x64.png', ...options }),
    ),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = event.notification.data?.url ?? '/workout'
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      if (windows.length > 0) {
        await windows[0].focus()
        if (url !== '/workout' && 'navigate' in windows[0]) await windows[0].navigate(url)
        return
      }
      await self.clients.openWindow(url)
    })(),
  )
})
