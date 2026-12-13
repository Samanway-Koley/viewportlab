let deferredPrompt = null;
const listeners = new Set();

function isStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    window.navigator.standalone === true
  );
}

export function getInstallState() {
  if (typeof window === 'undefined') {
    return { canInstall: false, installed: false, platform: 'unknown' };
  }
  const ua = window.navigator.userAgent || '';
  return {
    canInstall: Boolean(deferredPrompt),
    installed: isStandalone(),
    platform: /iPad|iPhone|iPod/i.test(ua) ? 'ios' : /Macintosh/i.test(ua) ? 'mac' : 'other'
  };
}

function notify() {
  const state = getInstallState();
  listeners.forEach((listener) => listener(state));
}

export function subscribeInstallState(listener) {
  listeners.add(listener);
  listener(getInstallState());
  return () => listeners.delete(listener);
}

export async function requestInstall() {
  if (!deferredPrompt) return { outcome: 'unavailable' };
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    notify();
    return choice;
  } catch {
    notify();
    return { outcome: 'unavailable' };
  }
}

// Capture the native prompt as early as possible; it can fire before React mounts.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
}
