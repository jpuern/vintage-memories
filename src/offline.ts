export function registerOffline(): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const badge = document.querySelector<HTMLElement>("#offline-ready");
  const service = navigator.serviceWorker;
  const worker = new URL(
    "sw.js",
    new URL(import.meta.env.BASE_URL, location.href),
  );
  let revision = 0;

  function check() {
    const token = ++revision;
    const controller = service.controller;
    if (!badge) return;
    badge.hidden = true;
    if (!controller) return;
    const channel = new MessageChannel();
    const timeout = setTimeout(() => channel.port1.close(), 2_000);
    channel.port1.onmessage = ({ data }) => {
      clearTimeout(timeout);
      channel.port1.close();
      if (token === revision) badge.hidden = data !== true;
    };
    controller.postMessage("offline-check", [channel.port2]);
  }

  service.addEventListener("controllerchange", check);
  window.addEventListener("offline", check);
  window.addEventListener("pageshow", check);
  service
    .register(worker)
    .then(check)
    .catch((error: unknown) => {
      console.warn("O editor ainda não está disponível offline.", error);
    });
}
