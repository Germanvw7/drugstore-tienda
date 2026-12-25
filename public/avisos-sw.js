// Muestra los avisos en el celular. Lo usan /equipo y /admin, por separado.
const area = new URL(self.registration.scope).pathname;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim())
);

self.addEventListener("push", (event) => {
  const message = event.data.json();
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(message.title, {
        body: message.body,
        icon: "/icons/panel-192.png",
        tag: message.url,
        renotify: true,
        requireInteraction: true,
        vibrate: [300, 150, 300, 150, 300],
        data: { url: message.url },
      }),
      // Si la lista está abierta, que aparezca el pedido sin esperar.
      self.clients
        .matchAll({ type: "window" })
        .then((windows) =>
          windows.forEach((w) => w.postMessage("aviso"))
        ),
    ])
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { url } = event.notification.data;
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then(async (windows) => {
      const open = windows.find((w) =>
        new URL(w.url).pathname.startsWith(area)
      );
      if (!open) return self.clients.openWindow(url);
      await open.focus();
      return open.navigate(url);
    })
  );
});
