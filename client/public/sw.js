self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key.startsWith('quorvexa-shell-')).map((key) => caches.delete(key)))
      )
      .finally(() => self.clients.claim())
  );
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: 'Quorvexa', body: event.data?.text() || 'New notification' };
  }

  const title = payload.title || 'Quorvexa';
  const options = {
    body: payload.body || 'You have a new update',
    tag: payload.tag || 'quorvexa-default',
    data: payload.data || {},
    badge: '/favicon.ico',
    icon: '/favicon.ico'
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const chatId = event.notification?.data?.chatId;
  const targetPath = chatId ? `/chats?chatId=${chatId}` : '/chats';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const appClient = clients.find((client) => client.url.includes('/chats') || client.url.includes('/login'));
      if (appClient) {
        appClient.focus();
        return appClient.navigate(targetPath);
      }
      return self.clients.openWindow(targetPath);
    })
  );
});
