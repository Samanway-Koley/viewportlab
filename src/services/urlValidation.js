const BLOCKED_SCHEMES = new Set([
  'javascript:',
  'data:',
  'file:',
  'blob:',
  'ftp:',
  'vbscript:',
  'mailto:',
  'tel:',
  'about:',
  'chrome:',
  'edge:',
  'view-source:',
  'ws:',
  'wss:'
]);

function isLocalhostHost(hostname) {
  if (!hostname) return false;
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '[::1]' || h === '0.0.0.0') return true;
  if (/^127(?:\.\d{1,3}){3}$/.test(h)) return true;
  if (h.endsWith('.localhost')) return true;
  return false;
}

function isPrivateNetworkHost(hostname) {
  if (!hostname) return false;
  const h = hostname.toLowerCase();
  if (h.endsWith('.local')) return true;
  const ipv4Match = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4Match) return false;
  const parts = ipv4Match.slice(1).map(Number);
  if (parts.some((n) => n < 0 || n > 255)) return false;
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

function isValidIPv4(hostname) {
  const match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return null;
  const parts = match.slice(1).map(Number);
  return parts.every((p) => p >= 0 && p <= 255);
}

/**
 * Domains that publicly and consistently send X-Frame-Options or a CSP
 * frame-ancestors directive that refuses third-party embedding.
 * This is factual reference data, not a guess: if the host is listed, the
 * preview iframe will very likely be refused by the browser.
 */
export const KNOWN_FRAME_BLOCKING_HOSTS = new Set([
  'youtube.com', 'm.youtube.com', 'www.youtube.com', 'youtu.be',
  'google.com', 'www.google.com',
  'facebook.com', 'www.facebook.com', 'm.facebook.com', 'fb.com', 'www.fb.com',
  'instagram.com', 'www.instagram.com',
  'twitter.com', 'x.com', 'mobile.twitter.com',
  'linkedin.com', 'www.linkedin.com',
  'github.com', 'www.github.com', 'gist.github.com',
  'amazon.com', 'www.amazon.com',
  'reddit.com', 'www.reddit.com', 'old.reddit.com',
  'netflix.com', 'www.netflix.com',
  'discord.com', 'www.discord.com',
  'twitch.tv', 'www.twitch.tv',
  'tiktok.com', 'www.tiktok.com',
  'whatsapp.com', 'www.whatsapp.com',
  'apple.com', 'www.apple.com',
  'microsoft.com', 'www.microsoft.com', 'login.microsoftonline.com',
  'stackoverflow.com', 'www.stackoverflow.com', 'stackexchange.com',
  'chatgpt.com', 'chat.openai.com', 'openai.com',
  'figma.com', 'www.figma.com',
  'notion.so', 'www.notion.so',
  'paypal.com', 'www.paypal.com',
  'dropbox.com', 'www.dropbox.com',
  'zoom.us', 'app.zoom.us',
  'wordpress.com', 'www.wordpress.com',
  'medium.com', 'www.medium.com'
]);

/** Correct brand casing for the most common embedding refusers. */
const BRAND_DISPLAY_NAMES = {
  youtube: 'YouTube',
  youtu: 'YouTube',
  google: 'Google',
  facebook: 'Facebook',
  instagram: 'Instagram',
  twitter: 'Twitter / X',
  x: 'Twitter / X',
  linkedin: 'LinkedIn',
  github: 'GitHub',
  gist: 'GitHub',
  amazon: 'Amazon',
  reddit: 'Reddit',
  netflix: 'Netflix',
  discord: 'Discord',
  twitch: 'Twitch',
  tiktok: 'TikTok',
  whatsapp: 'WhatsApp',
  apple: 'Apple',
  microsoft: 'Microsoft',
  login: 'Microsoft',
  stackoverflow: 'Stack Overflow',
  stackexchange: 'Stack Exchange',
  chatgpt: 'ChatGPT',
  chat: 'OpenAI',
  openai: 'OpenAI',
  figma: 'Figma',
  notion: 'Notion',
  paypal: 'PayPal',
  dropbox: 'Dropbox',
  zoom: 'Zoom',
  app: 'Zoom',
  wordpress: 'WordPress',
  medium: 'Medium',
  m: 'Facebook'
};

/**
 * Returns an honest, specific notice when the target host is a well-known
 * refuser of third-party embedding. Returns null when unknown.
 */
export function getEmbeddingRestrictionNotice(urlInfo) {
  if (!urlInfo || urlInfo.isLocalhost || urlInfo.isPrivateLan) return null;
  const host = String(urlInfo.hostname || '').toLowerCase();
  if (!KNOWN_FRAME_BLOCKING_HOSTS.has(host)) return null;

  const bare = host.replace(/^www\./, '');
  const brand = bare.split('.')[0];
  const display = BRAND_DISPLAY_NAMES[brand] || brand.charAt(0).toUpperCase() + brand.slice(1);

  return {
    host: display,
    message: `${display} sends an \`X-Frame-Options\` or \`Content-Security-Policy: frame-ancestors\` header that instructs browsers to refuse embedding it in other sites. No hosted web app can display it in an iframe without breaking that site's security rules.`
  };
}

/**
 * Validates and normalizes a user-entered target website URL.
 * Never performs network requests or silently upgrades explicit http:// to https://.
 */
export function validateTargetUrl(rawInput, options = {}) {
  const currentAppProtocol =
    options.appProtocol || (typeof window !== 'undefined' ? window.location.protocol : 'https:');

  if (typeof rawInput !== 'string') {
    return { ok: false, error: 'Please enter a website URL.' };
  }

  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Enter a website URL such as https://example.com or http://localhost:3000.'
    };
  }

  if (/\s/.test(trimmed)) {
    return {
      ok: false,
      error: 'URL cannot contain spaces. Check the address and try again.'
    };
  }

  // Detect explicit scheme if present
  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*:)/);
  let candidate = trimmed;
  let normalizedSchemeAdded = null;

  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (BLOCKED_SCHEMES.has(scheme)) {
      return {
        ok: false,
        error: `Blocked protocol "${scheme}". Only http:// and https:// website URLs are permitted.`
      };
    }
    if (scheme !== 'http:' && scheme !== 'https:') {
      // Could be host:port without scheme such as localhost:3000 or my-site.local:8080!
      const hostPortCandidate = trimmed.match(/^([a-zA-Z0-9.-]+):(\d{1,5})(?:\/.*)?$/);
      if (hostPortCandidate) {
        const potentialHost = hostPortCandidate[1];
        const assumed =
          isLocalhostHost(potentialHost) || isPrivateNetworkHost(potentialHost) ? 'http://' : 'https://';
        candidate = `${assumed}${trimmed}`;
        normalizedSchemeAdded = assumed;
      } else {
        return {
          ok: false,
          error: `Unsupported protocol "${scheme}". Enter an http:// or https:// website URL.`
        };
      }
    }
  } else {
    // Scheme omitted: inspect leading host token before slash/colon
    const hostPart = trimmed.split('/')[0].split(':')[0];
    const assumed =
      isLocalhostHost(hostPart) || isPrivateNetworkHost(hostPart) ? 'http://' : 'https://';
    candidate = `${assumed}${trimmed}`;
    normalizedSchemeAdded = assumed;
  }

  // Validate port explicitly if present in authority section before URL constructor normalizes
  const authorityMatch = candidate.match(/^https?:\/\/([^/?#]+)/i);
  if (!authorityMatch || !authorityMatch[1]) {
    return {
      ok: false,
      error: 'URL is missing a valid hostname.'
    };
  }

  const authority = authorityMatch[1];
  const ipv6PortMatch = authority.match(/^\[[^\]]+\]:(.*)$/);
  const regularPortMatch = !authority.startsWith('[') ? authority.match(/:([^:]*)$/) : null;
  const rawPort = ipv6PortMatch ? ipv6PortMatch[1] : regularPortMatch ? regularPortMatch[1] : null;

  if (rawPort !== null) {
    if (!/^\d+$/.test(rawPort)) {
      return {
        ok: false,
        error: `Invalid port "${rawPort}". Ports must be whole numbers between 1 and 65535.`
      };
    }
    const portNum = Number(rawPort);
    if (portNum < 1 || portNum > 65535) {
      return {
        ok: false,
        error: `Port ${portNum} is out of range (must be 1–65535).`
      };
    }
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      ok: false,
      error: 'Malformed URL syntax. Try a full address like https://example.com or http://localhost:3000.'
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      ok: false,
      error: 'Only http:// and https:// URLs are allowed.'
    };
  }

  const host = parsed.hostname;
  if (!host) {
    return {
      ok: false,
      error: 'URL is missing a hostname.'
    };
  }

  // Check malformed IPv4 like 999.999.999.999 or host without dot unless localhost/IPv6
  if (/^\d+(?:\.\d+)+$/.test(host)) {
    const validV4 = isValidIPv4(host);
    if (!validV4) {
      return {
        ok: false,
        error: `"${host}" is not a valid IPv4 address.`
      };
    }
  } else if (!host.startsWith('[') && !isLocalhostHost(host) && !host.includes('.')) {
    return {
      ok: false,
      error: `"${host}" does not look like a complete domain name (for local servers, use localhost or a valid IP).`
    };
  }

  if (host.includes('..') || host.startsWith('-') || host.endsWith('-')) {
    return {
      ok: false,
      error: `"${host}" is not a valid hostname.`
    };
  }

  const isLocal = isLocalhostHost(host);
  const isLan = isPrivateNetworkHost(host);
  const isHttp = parsed.protocol === 'http:';
  const appIsHttps = currentAppProtocol === 'https:';
  const hasMixedContentRisk = isHttp && appIsHttps;

  return {
    ok: true,
    url: parsed.toString(),
    hostname: host,
    protocol: parsed.protocol,
    port: parsed.port || '',
    normalizedSchemeAdded,
    isHttp,
    isLocalhost: isLocal,
    isPrivateLan: isLan,
    hasMixedContentRisk
  };
}

/**
 * Deterministic: modern browsers always block an http:// iframe inside an
 * https:// page ("blockable" mixed content). localhost / 127.0.0.1 / [::1]
 * are treated as potentially trustworthy, so they are NOT blocked.
 */
export function isMixedContentBlocked(urlInfo, appProtocol) {
  if (!urlInfo || urlInfo.protocol !== 'http:') return false;
  const proto =
    appProtocol || (typeof window !== 'undefined' ? window.location.protocol : 'https:');
  if (proto !== 'https:') return false;
  return !urlInfo.isLocalhost;
}

/** Sandbox token sets. Neither ever includes allow-top-navigation or allow-downloads. */
export const SANDBOX_POLICIES = {
  standard: 'allow-scripts allow-same-origin allow-forms',
  compatible:
    'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-presentation allow-pointer-lock'
};
