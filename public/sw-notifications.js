/* Chargé par sw.js : un clic sur une notification ramène l'appli au premier plan */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const app = windows.find((w) => w.url.startsWith(self.registration.scope));
      return app ? app.focus() : self.clients.openWindow(self.registration.scope);
    }),
  );
});
