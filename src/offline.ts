export function registerOffline(): void {
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    const worker = new URL(
      "sw.js",
      new URL(import.meta.env.BASE_URL, location.href),
    );
    navigator.serviceWorker.register(worker).catch((error: unknown) => {
      console.warn("O editor ainda não está disponível offline.", error);
    });
  }
}
