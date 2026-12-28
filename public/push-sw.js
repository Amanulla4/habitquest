/* Reminders. Loaded by the generated service worker. */

self.addEventListener('push', (event) => {
  const { title, body } = event.data.json()

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/pwa-192.png',
      tag: 'daily-reminder',
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windows) =>
        windows.length > 0
          ? windows[0].focus()
          : self.clients.openWindow('/')
      )
  )
})
