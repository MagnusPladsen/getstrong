const REST_NOTIFICATION = {
  title: 'Rest over',
  options: { body: 'Time for your next set.', tag: 'rest-timer', renotify: true, vibrate: [200, 100, 200], data: { url: '/workout' } },
}

/** Friend notifications carry encrypted JSON; an empty push is the rest timer. */
function readNotification(event) {
  try {
    const message = event.data ? event.data.json() : null
    if (message && typeof message.title === 'string' && typeof message.url === 'string' && message.url.startsWith('/')) {
      return { title: message.title, options: { body: message.body, tag: message.tag, data: { url: message.url } } }
    }
  } catch {
    // Not JSON: fall back to the rest alert.
  }
  return REST_NOTIFICATION
}

self.addEventListener('push', (event) => {
  const { title, options } = readNotification(event)
  event.waitUntil(self.registration.showNotification(title, { icon: '/pwa-192x192.png', badge: '/pwa-64x64.png', ...options }))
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
