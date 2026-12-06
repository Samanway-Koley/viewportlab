import { validateTargetUrl } from './urlValidation.js';

export const MAX_SHARE_URL_LENGTH = 1850;
const VALID_LAYOUTS = new Set(['grid', 'strip', 'focus', 'compact']);

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(base64Url) {
  const padded = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function buildCleanConfigPayload({ targetUrl, viewports, layout, scaleMode, zoom }) {
  return {
    schemaVersion: 1,
    app: 'Viewport Lab',
    exportedAt: new Date().toISOString(),
    targetUrl: targetUrl || '',
    layout: VALID_LAYOUTS.has(layout) ? layout : 'grid',
    scaleMode: scaleMode === 'manual' ? 'manual' : 'fit',
    zoom: typeof zoom === 'number' && Number.isFinite(zoom) ? Number(zoom.toFixed(2)) : 0.55,
    viewports: (viewports || []).map((vp) => ({
      name: String(vp.name || 'Viewport').slice(0, 60),
      width: Math.max(100, Math.min(10000, Math.round(Number(vp.width) || 390))),
      height: Math.max(100, Math.min(10000, Math.round(Number(vp.height) || 844))),
      dpr: typeof vp.dpr === 'number' && vp.dpr > 0 ? vp.dpr : null
    }))
  };
}

export function createShareLink({ targetUrl, viewports, layout, scaleMode, zoom }) {
  // Compact tuple format keeps hash short
  const compact = {
    v: 1,
    u: targetUrl || '',
    l: VALID_LAYOUTS.has(layout) ? layout : 'grid',
    m: scaleMode === 'manual' ? 'manual' : 'fit',
    z: typeof zoom === 'number' ? Number(zoom.toFixed(2)) : 0.55,
    p: (viewports || []).map((vp) => [
      String(vp.name || 'Viewport').slice(0, 48),
      Math.round(Number(vp.width) || 390),
      Math.round(Number(vp.height) || 844),
      typeof vp.dpr === 'number' && vp.dpr > 0 ? vp.dpr : null
    ])
  };

  const encoded = toBase64Url(JSON.stringify(compact));
  const baseHref =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}${window.location.search}`
      : 'https://samanway-koley.github.io/viewportlab/';
  const fullUrl = `${baseHref}#share=${encoded}`;

  if (fullUrl.length > MAX_SHARE_URL_LENGTH) {
    return {
      ok: false,
      tooLarge: true,
      length: fullUrl.length,
      maxLength: MAX_SHARE_URL_LENGTH,
      error: `Configuration link is ${fullUrl.length} characters (limit: ${MAX_SHARE_URL_LENGTH}). Export or copy Configuration JSON instead.`
    };
  }

  return {
    ok: true,
    url: fullUrl,
    length: fullUrl.length,
    maxLength: MAX_SHARE_URL_LENGTH
  };
}

export function parseShareHash(hashString) {
  if (!hashString || typeof hashString !== 'string') return null;
  const cleaned = hashString.startsWith('#') ? hashString.slice(1) : hashString;
  const params = new URLSearchParams(cleaned);
  const rawShare = params.get('share');
  if (!rawShare) return null;

  if (rawShare.length > 4000) {
    return { ok: false, error: 'Shared link payload exceeded maximum safe size.' };
  }

  try {
    const decoded = JSON.parse(fromBase64Url(rawShare));
    if (!decoded || typeof decoded !== 'object' || decoded.v !== 1 || !Array.isArray(decoded.p)) {
      return { ok: false, error: 'Shared link format is invalid or unsupported.' };
    }

    let safeUrl = '';
    let urlWarning = null;
    if (decoded.u) {
      const check = validateTargetUrl(String(decoded.u));
      if (check.ok) {
        safeUrl = check.url;
      } else {
        urlWarning = `Ignored invalid shared URL (${check.error}).`;
      }
    }

    const viewports = decoded.p
      .slice(0, 80)
      .map((entry, idx) => {
        if (!Array.isArray(entry) || entry.length < 3) return null;
        const name = String(entry[0] || `Viewport ${idx + 1}`).slice(0, 60);
        const width = Number(entry[1]);
        const height = Number(entry[2]);
        const dpr = entry[3] !== null && entry[3] !== undefined ? Number(entry[3]) : null;
        if (!Number.isInteger(width) || width < 100 || width > 10000) return null;
        if (!Number.isInteger(height) || height < 100 || height > 10000) return null;
        return {
          name,
          width,
          height,
          dpr: dpr && Number.isFinite(dpr) && dpr > 0 && dpr <= 10 ? dpr : null
        };
      })
      .filter(Boolean);

    if (viewports.length === 0) {
      return { ok: false, error: 'Shared link contained no valid viewport dimensions.' };
    }

    return {
      ok: true,
      urlWarning,
      config: {
        targetUrl: safeUrl,
        layout: VALID_LAYOUTS.has(decoded.l) ? decoded.l : 'grid',
        scaleMode: decoded.m === 'manual' ? 'manual' : 'fit',
        zoom:
          typeof decoded.z === 'number' && decoded.z >= 0.2 && decoded.z <= 1
            ? decoded.z
            : 0.55,
        viewports
      }
    };
  } catch {
    return { ok: false, error: 'Could not decode shared configuration link.' };
  }
}
