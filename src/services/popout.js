/**
 * Opens the target in a real top-level browser window sized to the requested
 * CSS viewport. Because it is a top-level window (not an iframe),
 * X-Frame-Options / CSP frame-ancestors and iframe mixed-content rules do not
 * apply, so sites that refuse embedding still render here.
 *
 * Honest caveats: browsers may clamp the size to the screen or to a minimum
 * window width, and mobile browsers ignore sizing and open a normal tab.
 * Must be called from a user gesture or the popup blocker will stop it.
 */
export function openViewportWindow(url, width, height, label = 'viewport') {
  if (typeof window === 'undefined' || !url) return { ok: false, reason: 'unavailable' };

  const screenW = window.screen?.availWidth || 1920;
  const screenH = window.screen?.availHeight || 1080;
  const w = Math.max(200, Math.min(Math.round(width), screenW));
  const h = Math.max(200, Math.min(Math.round(height), screenH));
  const left = Math.max(0, Math.round((screenW - w) / 2));
  const top = Math.max(0, Math.round((screenH - h) / 3));

  const name = `bpd_${String(label).replace(/[^a-z0-9]/gi, '_').slice(0, 40)}_${w}x${h}`;
  const features = `popup=yes,width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`;

  const win = window.open(url, name, features);
  if (!win) return { ok: false, reason: 'blocked' };

  // Sever the opener synchronously, before the cross-origin page can run.
  try {
    win.opener = null;
  } catch {
    /* ignore */
  }

  return { ok: true, clamped: w !== Math.round(width) || h !== Math.round(height), width: w, height: h };
}
