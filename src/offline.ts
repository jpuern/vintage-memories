function ask(worker: ServiceWorker, action: string): Promise<boolean> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const finish = (value: boolean) => {
      clearTimeout(timeout);
      channel.port1.close();
      resolve(value);
    };
    const timeout = setTimeout(
      () => finish(false),
      action === "offline-check" ? 2_000 : 30_000,
    );
    channel.port1.onmessage = ({ data }) => finish(data === true);
    try {
      worker.postMessage(action, [channel.port2]);
    } catch {
      channel.port2.close();
      finish(false);
    }
  });
}

export function registerOffline(): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const badge = document.querySelector<HTMLElement>("#offline-ready");
  const update = document.querySelector<HTMLElement>("#app-update");
  const retry = document.querySelector<HTMLButtonElement>("#retry-offline");
  if (!badge || !update || !retry) return;
  const service = navigator.serviceWorker;
  const worker = new URL(
    "sw.js",
    new URL(import.meta.env.BASE_URL, location.href),
  );
  const development = new URLSearchParams(location.search).get("dev") === "1";
  let revision = 0;
  let registration: ServiceWorkerRegistration | undefined;
  let devWorker: ServiceWorker | null = null;

  const check = async () => {
    const token = ++revision;
    const controller = service.controller;
    update.hidden = !registration?.waiting || !controller;
    const ready = controller ? await ask(controller, "offline-check") : false;
    if (token !== revision) return;
    badge.hidden = !ready;
    retry.hidden =
      ready || !navigator.onLine || Boolean(registration?.installing);
    if (
      controller &&
      ready &&
      development &&
      controller !== devWorker &&
      navigator.onLine
    ) {
      devWorker = controller;
      document.documentElement.dataset.offlineDev = String(
        await ask(controller, "offline-dev"),
      );
    }
  };

  const observe = (candidate: ServiceWorker | null) => {
    candidate?.addEventListener("statechange", () => void check());
  };
  const connect = async () => {
    // After a failed first install the browser can discard its registration.
    const next = await service.register(worker, { updateViaCache: "none" });
    if (registration !== next) {
      registration = next;
      next.addEventListener("updatefound", () => {
        observe(next.installing);
        void check();
      });
    }
    observe(next.installing);
  };
  const retryUpdate = () => {
    if (navigator.onLine && registration)
      void registration.update().catch(() => undefined);
    void check();
  };

  service.addEventListener("controllerchange", () => void check());
  window.addEventListener("offline", () => void check());
  window.addEventListener("online", retryUpdate);
  window.addEventListener("pageshow", retryUpdate);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) retryUpdate();
  });
  retry.addEventListener("click", async () => {
    retry.disabled = true;
    try {
      if (service.controller) await ask(service.controller, "offline-repair");
      else await connect();
    } catch {
      // Keep the app usable online and leave the retry action available.
    } finally {
      retry.disabled = false;
      await check();
    }
  });
  void connect()
    .catch(() => undefined)
    .finally(() => void check());
}
