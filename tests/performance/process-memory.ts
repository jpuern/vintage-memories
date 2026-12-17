import { spawn } from "node:child_process";

export async function startMemorySampler(ids: number[]) {
  if (process.platform !== "win32" || ids.length === 0) {
    return () => undefined;
  }

  const child = spawn(
    "powershell.exe",
    [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      `
    $browserIds = @(${ids.filter((id) => Number.isSafeInteger(id) && id > 0).join(",")})
    while ($true) {
      $processes = Get-Process -Id $browserIds -ErrorAction SilentlyContinue
      ($processes | Measure-Object -Property WorkingSet64 -Sum).Sum
      Start-Sleep -Milliseconds 75
    }
  `,
    ],
    { windowsHide: true, stdio: ["ignore", "pipe", "ignore"] },
  );

  let baseline: number | undefined;
  let peak = 0;
  let pending = "";
  await new Promise<void>((resolve) => {
    const timeout = setTimeout(resolve, 2500);
    const ready = () => {
      clearTimeout(timeout);
      resolve();
    };
    child.on("error", ready);
    child.on("exit", ready);
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      const lines = (pending + chunk).split(/\r?\n/);
      pending = lines.pop() ?? "";
      for (const line of lines) {
        const bytes = Number(line);
        if (bytes > 0) {
          baseline ??= bytes;
          peak = Math.max(bytes, peak);
          ready();
        }
      }
    });
  });

  return () => {
    child.kill();
    return baseline === undefined ? undefined : (peak - baseline) / 1024 ** 2;
  };
}
