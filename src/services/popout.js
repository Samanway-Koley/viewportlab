import { analyzeTargetUrl } from './preflight.js';

/** Open a target as a top-level page in a browser popup. The content viewport
 * is approximate because browser chrome, screen limits, and OS policies vary. */
function openWindow(url, width, height, label, { shell = false, sandboxMode = 'standard' } = {}) {
  if (typeof window === 'undefined' || !url) return { ok: false, reason: 'unavailable' };
  const W = Math.max(320, Math.round(Number(width) || 320));
  const H = Math.max(320, Math.round(Number(height) || 320));
  const screenW = window.screen?.availWidth || 1920;
  const screenH = window.screen?.availHeight || 1080;
  const chromeW = Math.max(0, (window.outerWidth || 0) - (window.innerWidth || 0)) || 40;
  const chromeH = Math.max(0, (window.outerHeight || 0) - (window.innerHeight || 0)) || 120;
  const requestedW = shell ? Math.max(W + chromeW, 600) : W + chromeW;
  const requestedH = H + chromeH + (shell ? 120 : 0);
  const w = Math.min(requestedW, screenW);
  const h = Math.min(requestedH, screenH);
  const left = Math.max(0, Math.round((screenW - w) / 2));
  const top = Math.max(0, Math.round((screenH - h) / 3));
  const kind = shell ? 'tools' : 'site';
  const name = `viewport_${kind}_${String(label || 'site').replace(/[^a-z0-9]/gi, '_').slice(0, 28)}_${W}x${H}`;
  const features = `popup=yes,width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`;
  const destination = shell ? new URL(`${window.location.origin}${window.location.pathname}`) : null;
  if (shell) {
    destination.searchParams.set('popup', '1');
    destination.searchParams.set('url', url);
    destination.searchParams.set('w', String(W));
    destination.searchParams.set('h', String(H));
    destination.searchParams.set('label', label || 'Viewport Lab');
    destination.searchParams.set('sandbox', sandboxMode === 'compatible' ? 'compatible' : 'standard');
  }
  const popup = window.open(shell ? destination.href : url, name, features);
  if (!popup) return { ok: false, reason: 'blocked' };
  try { popup.opener = null; } catch {}
  return { ok: true, shell, width: w, height: h, exactWidth: W, exactHeight: H, clamped: w < requestedW || h < requestedH };
}

export function openViewportWindow(url, width, height, label = 'viewport') {
  return openWindow(url, width, height, label, { shell: false });
}

export function openViewportToolsWindow(url, width, height, label = 'Viewport Lab', sandboxMode = 'standard') {
  let parsed = null;
  try { const target = new URL(url); parsed = { url, hostname: target.hostname, protocol: target.protocol }; } catch {}
  const analysis = analyzeTargetUrl(parsed);
  // HTTP targets, mixed-content pages, and known frame-denying hosts must be opened
  // top-level. A viewport iframe cannot override the target site's framing policy.
  const directRequired = parsed?.protocol === 'http:' || Boolean(analysis?.mixedContent || analysis?.restricted);
  return openWindow(url, width, height, label, { shell: !directRequired, sandboxMode });
}
