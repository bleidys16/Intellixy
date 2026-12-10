/** Instalar la app en la pantalla de inicio. */
import { useSyncExternalStore } from "react";

interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

// El navegador avisa una sola vez, al cargar la página: se guarda para cuando la persona toque "Instalar".
let promptEvent: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    promptEvent = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    promptEvent = null;
    notify();
  });
}

/** Ya se está usando como app: instalada en la pantalla de inicio o dentro de la app de Android. */
function runningAsApp(): boolean {
  const native = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
  return (
    Boolean(native) ||
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as { standalone?: boolean }).standalone === true
  );
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Si tiene sentido ofrecer la instalación. */
export function useCanInstall(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => !installed && !runningAsApp(),
    () => false,
  );
}

/** Abre la ventana de instalación del navegador. false si no la hay y toca explicar cómo hacerlo a mano. */
export async function promptInstall(): Promise<boolean> {
  if (!promptEvent) return false;
  const event = promptEvent;
  promptEvent = null;
  await event.prompt();
  return true;
}

export function isAppleMobile(): boolean {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}
