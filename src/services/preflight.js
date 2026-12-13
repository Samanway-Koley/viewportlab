import { getEmbeddingRestrictionNotice } from './urlValidation.js';

const BLOCKED = ['youtube.com', 'youtu.be', 'facebook.com', 'fb.com', 'instagram.com', 'x.com', 'twitter.com', 'linkedin.com', 'google.com', 'github.com', 'reddit.com'];

export function analyzeTargetUrl(urlInfo) {
  if (!urlInfo?.url) return null;
  let parsed;
  try { parsed = new URL(urlInfo.url); } catch { return null; }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)?.slice(1).map(Number);
  const privateIp = !!ipv4 && (ipv4[0] === 10 || (ipv4[0] === 192 && ipv4[1] === 168) || (ipv4[0] === 172 && ipv4[1] >= 16 && ipv4[1] <= 31));
  const local = host === 'localhost' || host === '::1' || host === '127.0.0.1' || host.endsWith('.local') || privateIp;
  const restricted = BLOCKED.some((domain) => host === domain || host.endsWith(`.${domain}`));
  const mixedContent = typeof window !== 'undefined' && window.location.protocol === 'https:' && parsed.protocol === 'http:';
  const restriction = getEmbeddingRestrictionNotice(urlInfo);
  return {
    mixedContent, local, restricted,
    reason: mixedContent ? 'Mixed Content (HTTP)' : local ? 'Localhost / LAN Restricted' : restricted ? 'Blocked by X-Frame-Options / CSP' : null,
    message: mixedContent
      ? 'This workspace is HTTPS, so browsers block HTTP pages inside frames. Try the site’s HTTPS address; for HTTP-only sites, run Viewport Lab locally at http://localhost or open the target directly. Some browsers also offer an explicit insecure-content site setting.'
      : local
        ? 'Local and private-network pages are reachable only from this device/network. Start the local server and use its LAN-reachable address when testing from another device; browser security may still restrict access.'
        : restricted
          ? `${restriction?.host || host} is known to restrict third-party framing. Open it in a dedicated window, or use the site’s supported embed URL.`
          : ''
  };
}

export function getYouTubeEmbedUrl(value) {
  try {
    const u = new URL(value);
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    let id = '';
    if (host === 'youtu.be') id = u.pathname.split('/').filter(Boolean)[0] || '';
    else if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
      const parts = u.pathname.split('/').filter(Boolean);
      if (u.pathname === '/watch') id = u.searchParams.get('v') || '';
      else if (['shorts', 'live', 'embed'].includes(parts[0])) id = parts[1] || '';
    }
    return /^[\w-]{6,20}$/.test(id) ? `https://www.youtube.com/embed/${id}` : null;
  } catch { return null; }
}

export function deviceChassis(item) {
  const name = `${item?.name || ''} ${item?.presetId || ''}`.toLowerCase();
  const presetCategory = item?.category;
  // Explicit device families outrank the legacy chassisCategory metadata. This is important
  // for foldables and watches, whose older records were incorrectly labelled as phones.
  const category = presetCategory === 'foldable' || /fold|razr|z flip|z fold/.test(name) ? 'foldable'
    : presetCategory === 'wearable' || /apple watch|wear os|watch ultra/.test(name) ? 'watch'
      : /ipad|tablet/.test(name) ? 'tablet'
        : presetCategory === 'tv' ? 'desktop'
          : ['phone', 'tablet', 'laptop', 'ultrawide'].includes(presetCategory) ? presetCategory
            : presetCategory === 'desktop' ? (item?.chassisCategory === 'ultrawide' ? 'ultrawide' : 'desktop')
              : ['phone', 'tablet', 'laptop', 'desktop', 'ultrawide', 'foldable', 'watch'].includes(item?.chassisCategory) ? item.chassisCategory
                : /laptop|macbook|notebook/.test(name) ? 'laptop'
                  : /phone|iphone|pixel|galaxy/.test(name) ? 'phone'
                    : (Number(item?.width || item?.viewportWidth) >= 2560 ? 'ultrawide' : 'desktop');
  let cutout = 'none';
  if (/dynamic island|iphone (14 pro|15|16)/.test(name)) cutout = 'dynamic-island';
  else if (/iphone (x|11|12|13)|notch/.test(name)) cutout = 'notch';
  else if (/pixel|galaxy|punch/.test(name) && ['phone', 'foldable'].includes(category)) cutout = 'punch-hole';
  else if (/iphone se|home button|classic ipad/.test(name)) cutout = 'home-button';
  else if (['laptop', 'foldable'].includes(category) && !/watch/.test(name)) cutout = 'webcam-dot';
  const bezelWidth = category === 'phone' ? 10 : category === 'tablet' ? 16 : category === 'foldable' ? 11 : category === 'watch' ? 9 : 12;
  const finish = /titanium/.test(name) ? 'titanium' : /silver|imac/.test(name) ? 'silver' : /space gray|macbook/.test(name) ? 'space-gray' : 'midnight';
  const foldOpen = category === 'foldable' && /inner|main|unfold/.test(name);
  return {
    chassisCategory: category,
    foldOpen,
    bezelWidth: Number(item?.bezelWidth) || bezelWidth,
    outerRadius: Number(item?.outerRadius) || (category === 'phone' ? 28 : category === 'foldable' ? 26 : category === 'tablet' ? 20 : category === 'watch' ? 32 : 14),
    innerRadius: Number(item?.innerRadius) || (category === 'phone' ? 18 : category === 'foldable' ? 20 : category === 'tablet' ? 13 : category === 'watch' ? 25 : 5),
    cutout: category === 'watch' ? 'none' : (item?.cutout || cutout),
    sideButtons: category === 'watch' ? false : (typeof item?.sideButtons === 'boolean' ? item.sideButtons : ['phone', 'tablet', 'foldable'].includes(category)),
    hasCrown: category === 'watch',
    chinOrStand: typeof item?.chinOrStand === 'boolean' ? item.chinOrStand : ['laptop', 'desktop', 'ultrawide'].includes(category),
    finish: item?.finish || finish
  };
}
