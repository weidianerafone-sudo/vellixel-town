import { create } from "zustand";

/** Chromium's own question, which a page may ask once for each time that it is offered. */
interface InstallEvent extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Where the browser hides its own way to install the game. */
export type Way = "ios" | "android" | "mac" | "desktop" | "none";

interface InstallState {
  /** The game runs as an app, or was just installed. */
  installed: boolean;
  offer: InstallEvent | null;
  /** Shows how to do it by hand. */
  help: Way | null;
}

export const useInstall = create<InstallState>(() => ({ installed: false, offer: null, help: null }));

const inApp = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

function way(): Way {
  const ua = navigator.userAgent;
  // An iPad says that it is a Mac, but no Mac has a touch screen.
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/.test(ua)) return "android";
  if (/Macintosh/.test(ua) && /Version\/\d+.*Safari/.test(ua)) return "mac";
  return /Chrome\//.test(ua) ? "desktop" : "none";
}

/** Asks the browser to install the game, or shows how to when it has no such question. */
export async function install(): Promise<void> {
  const { offer } = useInstall.getState();
  if (!offer) return useInstall.setState({ help: way() });
  useInstall.setState({ offer: null });
  const { outcome } = await offer.prompt();
  if (outcome === "accepted") useInstall.setState({ installed: true });
}

/** Called once, as early as possible: browsers make their offer while the island is still being drawn. */
export function wakeInstall(): void {
  useInstall.setState({ installed: inApp() });
  // An app may ask to keep its saves when the device runs out of room.
  if (inApp()) void navigator.storage?.persist?.().catch(() => {});
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    useInstall.setState({ offer: e as InstallEvent, installed: false });
  });
  window.addEventListener("appinstalled", () => useInstall.setState({ installed: true, offer: null, help: null }));
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
  // Without it the game still runs, only not without internet.
  const start = () => void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}
