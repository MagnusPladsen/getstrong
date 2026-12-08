self.addEventListener('push', (event) => {
  event.waitUntil(
    self.registration.showNotification('Rest over', {
      body: 'Time for your next set.',
      tag: 'rest-timer',
      renotify: true,
      icon: '/pwa-192x192.png',
      badge: '/pwa-64x64.png',
      vibrate: [200, 100, 200],
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      if (windows.length > 0) {
        await windows[0].focus()
        return
      }
      await self.clients.openWindow('/workout')
    })(),
  )
})
