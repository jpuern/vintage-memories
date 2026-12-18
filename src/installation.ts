interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function initializeInstallation(): void {
  if (!import.meta.env.PROD || !window.isSecureContext) return;
  const button = document.querySelector<HTMLButtonElement>("#install-app");
  const help = document.querySelector<HTMLDetailsElement>("#install-help");
  if (!button || !help) return;
  const standalone = window.matchMedia("(display-mode: standalone)");
  const fullscreen = window.matchMedia("(display-mode: fullscreen)");
  const minimal = window.matchMedia("(display-mode: minimal-ui)");
  let prompt: InstallPrompt | undefined;
  let installed = false;
  let asked = false;

  const refresh = () => {
    const launched =
      installed ||
      standalone.matches ||
      fullscreen.matches ||
      minimal.matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    button.hidden = launched || asked || !prompt;
    help.hidden = launched || !button.hidden;
  };

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    prompt = event as InstallPrompt;
    refresh();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    prompt = undefined;
    refresh();
  });
  for (const mode of [standalone, fullscreen, minimal])
    mode.addEventListener("change", refresh);
  button.addEventListener("click", async () => {
    if (!prompt || asked) return;
    const chosen = prompt;
    prompt = undefined;
    asked = true;
    refresh();
    try {
      await chosen.prompt();
      installed = (await chosen.userChoice).outcome === "accepted";
    } catch {
      // The browser may have invalidated the prompt. The manual help remains.
    }
    refresh();
  });
  refresh();
}
