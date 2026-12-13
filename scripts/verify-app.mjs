import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import { validateTargetUrl } from '../src/services/urlValidation.js';
import { analyzeTargetUrl, getYouTubeEmbedUrl, deviceChassis } from '../src/services/preflight.js';
import { openViewportToolsWindow, openViewportWindow } from '../src/services/popout.js';
import { MOCKUP_FRAMES, getAutoMockupFrame, getMockupGeometry } from '../src/services/mockupFrames.js';
import {
  validateCustomViewportInput,
  generateWidthSweep,
  generateBreakpointBoundaries
} from '../src/services/deviceData.js';
import { createShareLink, parseShareHash } from '../src/services/shareConfig.js';
import { validateImportedWorkspaceJson } from '../src/services/exportImport.js';
import {
  getEmbeddingRestrictionNotice,
  isMixedContentBlocked,
  SANDBOX_POLICIES
} from '../src/services/urlValidation.js';
import {
  loadAllStoredState,
  safeReadStorage,
  savePreferences
} from '../src/services/workspaceStorage.js';
import {
  resolveEffectiveTheme,
  applyResolvedThemeToDocument
} from '../src/services/theme.js';

// Provide browser DOM globals for DOMParser & CSS.escape
const bootstrapDom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'https://example.github.io/viewportlab/'
});
globalThis.DOMParser = bootstrapDom.window.DOMParser;
globalThis.window = bootstrapDom.window;
globalThis.CSS = {
  escape: (val) => String(val).replace(/[^a-zA-Z0-9_-]/g, '\\$&')
};

console.log('Running Viewport Lab verification suite...\n');

// 1. URL Handling & Security Checks
{
  const httpsRes = validateTargetUrl('https://example.com/path?x=1', { appProtocol: 'https:' });
  assert.equal(httpsRes.ok, true);
  assert.equal(httpsRes.url, 'https://example.com/path?x=1');
  assert.equal(httpsRes.hasMixedContentRisk, false);

  const schemeLess = validateTargetUrl('example.com', { appProtocol: 'https:' });
  assert.equal(schemeLess.ok, true);
  assert.equal(schemeLess.url, 'https://example.com/');
  assert.equal(schemeLess.normalizedSchemeAdded, 'https://');

  const httpMixed = validateTargetUrl('http://example.com', { appProtocol: 'https:' });
  assert.equal(httpMixed.ok, true);
  assert.equal(httpMixed.url, 'http://example.com/');
  assert.equal(httpMixed.hasMixedContentRisk, true);

  const localPort = validateTargetUrl('http://localhost:3000/app', { appProtocol: 'https:' });
  assert.equal(localPort.ok, true);
  assert.equal(localPort.isLocalhost, true);
  assert.equal(localPort.port, '3000');

  const loopback = validateTargetUrl('127.0.0.1:5173', { appProtocol: 'http:' });
  assert.equal(loopback.ok, true);
  assert.equal(loopback.isLocalhost, true);
  assert.equal(loopback.url, 'http://127.0.0.1:5173/');

  for (const dangerous of [
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'file:///etc/passwd',
    'blob:https://example.com/123',
    'ftp://files.example.com',
    'http://localhost:99999',
    'http://999.999.999.999',
    ''
  ]) {
    const blocked = validateTargetUrl(dangerous);
    assert.equal(blocked.ok, false, `Expected "${dangerous}" to be rejected`);
  }
  const httpInfo = validateTargetUrl('http://example.com');
  assert.equal(analyzeTargetUrl(httpInfo).mixedContent, true);
  assert.equal(analyzeTargetUrl(validateTargetUrl('http://172.31.9.4')).local, true);
  let popupTarget = '';
  const originalWindowOpen = window.open;
  window.open = (target) => { popupTarget = target; return { opener: window }; };
  const httpPopup = openViewportWindow('http://example.com/legacy', 390, 844, 'HTTP test');
  assert.equal(httpPopup.ok, true);
  assert.equal(httpPopup.shell, false, 'HTTP-only pages must be opened directly, not embedded in an iframe popup shell');
  assert.equal(popupTarget, 'http://example.com/legacy');
  const httpsPopup = openViewportWindow('https://example.com/normal', 1280, 800, 'HTTPS test');
  assert.equal(httpsPopup.ok, true);
  assert.equal(httpsPopup.shell, false, 'HTTPS targets must also open top-level so frame-denying sites can load');
  assert.equal(popupTarget, 'https://example.com/normal');
  const directToolsPopup = openViewportToolsWindow('http://example.com/legacy', 390, 844, 'HTTP QA', 'compatible');
  assert.equal(directToolsPopup.ok, true);
  assert.equal(directToolsPopup.shell, false, 'HTTP preview addresses must use top-level navigation rather than an iframe tools shell');
  assert.equal(popupTarget, 'http://example.com/legacy');
  const toolsPopup = openViewportToolsWindow('https://example.com/tools', 390, 844, 'Phone QA', 'compatible');
  assert.equal(toolsPopup.ok, true);
  assert.equal(toolsPopup.shell, true);
  const toolsUrl = new URL(popupTarget);
  assert.equal(toolsUrl.searchParams.get('popup'), '1');
  assert.equal(toolsUrl.searchParams.get('url'), 'https://example.com/tools');
  assert.equal(toolsUrl.searchParams.get('w'), '390');
  assert.equal(toolsUrl.searchParams.get('h'), '844');
  assert.equal(toolsUrl.searchParams.get('sandbox'), 'compatible');
  window.open = originalWindowOpen;
  assert.equal(getYouTubeEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'https://www.youtube.com/embed/dQw4w9WgXcQ');
  console.log('✓ URL security, preflight, YouTube embed, localhost, scheme normalization, and mixed-content checks passed');
}

// 2. Device JSON Schema Integrity
{
  const srcDevices = JSON.parse(fs.readFileSync(new URL('../src/data/devices.json', import.meta.url), 'utf8'));
  const pubDevices = JSON.parse(fs.readFileSync(new URL('../public/devices/devices.json', import.meta.url), 'utf8'));
  assert.equal(srcDevices.length, pubDevices.length);
  assert.equal(srcDevices.length, 112, 'Expected the curated 112-entry device database');

  const VALID_CATEGORIES = new Set([
    'phone', 'foldable', 'tablet', 'laptop', 'desktop', 'wearable', 'tv', 'breakpoint'
  ]);

  const ids = new Set();
  const categories = new Set();
  const widths = new Set();
  for (const dev of srcDevices) {
    assert.ok(!ids.has(dev.id), `Duplicate ID: ${dev.id}`);
    ids.add(dev.id);
    assert.ok(Number.isInteger(dev.viewportWidth) && dev.viewportWidth > 0);
    assert.ok(Number.isInteger(dev.viewportHeight) && dev.viewportHeight > 0);
    if (dev.devicePixelRatio !== null) {
      assert.ok(typeof dev.devicePixelRatio === 'number' && dev.devicePixelRatio > 0);
    }
    assert.equal(typeof dev.isGenericPreset, 'boolean');
    assert.ok(VALID_CATEGORIES.has(dev.category), `Unknown category "${dev.category}" on ${dev.id}`);
    assert.ok(getAutoMockupFrame(dev), `Missing device-frame thumbnail match for ${dev.id}`);
    categories.add(dev.category);
    widths.add(dev.viewportWidth);
  }

  // Every category from the user's list must be represented
  for (const cat of ['phone', 'foldable', 'tablet', 'laptop', 'desktop', 'wearable', 'tv', 'breakpoint']) {
    assert.ok(categories.has(cat), `Missing category "${cat}" in device database`);
  }

  // Spot-check that key entries from the provided list are present with exact dimensions
  const byId = Object.fromEntries(srcDevices.map((d) => [d.id, d]));
  const spotChecks = [
    ['apple-watch-45mm', 198, 242],
    ['galaxy-z-fold-inner-unfolded', 904, 1092],
    ['super-ultrawide-32-9', 5120, 1440],
    ['smart-tv-4k', 3840, 2160],
    ['bp-desktop-4k-3840', 3840, 2160],
    ['iphone-15-16-pro-max', 440, 956],
    ['macbook-pro-16-m1-m4', 1728, 1117],
    ['pixel-fold-inner-unfolded', 841, 701]
  ];
  for (const [id, w, h] of spotChecks) {
    assert.ok(byId[id], `Missing expected device "${id}"`);
    assert.equal(byId[id].viewportWidth, w, `${id} width`);
    assert.equal(byId[id].viewportHeight, h, `${id} height`);
  }

  // Every preset gets a usable chassis profile (and guards against undefined bezel regressions).
  for (const dev of srcDevices) {
    const profile = deviceChassis({ ...dev, presetId: dev.id });
    assert.ok(Number.isFinite(profile.bezelWidth) && profile.bezelWidth > 0, `Missing chassis profile for ${dev.id}`);
  }
  assert.equal(deviceChassis(byId['iphone-15-16-pro-max']).chassisCategory, 'phone');
  assert.equal(deviceChassis(byId['ipad-pro-11-m1-m2-m4']).chassisCategory, 'tablet');
  assert.equal(deviceChassis(byId['macbook-pro-16-m1-m4']).chassisCategory, 'laptop');
  assert.equal(deviceChassis(byId['super-ultrawide-32-9']).chassisCategory, 'ultrawide');
  assert.equal(deviceChassis(byId['apple-watch-45mm']).chassisCategory, 'watch');
  assert.equal(deviceChassis(byId['galaxy-z-fold-outer-cover']).chassisCategory, 'foldable');
  assert.equal(deviceChassis(byId['galaxy-z-fold-inner-unfolded']).foldOpen, true);
  assert.equal(MOCKUP_FRAMES.length, 102, 'Expected every mockup in the authorized source library');
  for (const frame of MOCKUP_FRAMES) {
    assert.ok(frame.screen.x >= 0 && frame.screen.y >= 0);
    assert.ok(frame.screen.width > 0 && frame.screen.height > 0);
    assert.ok(frame.screen.x + frame.screen.width <= frame.width);
    assert.ok(frame.screen.y + frame.screen.height <= frame.height);
    assert.ok(fs.existsSync(new URL(`../public/mockups/${frame.id}.png`, import.meta.url)), `Missing mockup asset ${frame.id}`);
  }
  assert.equal(getAutoMockupFrame(byId['iphone-15-16-pro-max']).category, 'phone');
  assert.equal(getAutoMockupFrame(byId['apple-watch-45mm']).category, 'watch');
  assert.equal(getAutoMockupFrame(byId['galaxy-z-fold-inner-unfolded']).category, 'foldable');
  assert.equal(getMockupGeometry(MOCKUP_FRAMES.find((frame) => frame.id === 'apple-ipad-pro-13-2026'), { width: 1194, height: 834 }).rotation, 90);

  // Breakpoint presets must be flagged as generic
  assert.equal(byId['bp-xs-320'].isGenericPreset, true);
  assert.equal(byId['iphone-15-16-pro-max'].isGenericPreset, false);

  console.log(`✓ Device dataset schema verified (${srcDevices.length} unique entries, 8 categories, 0 duplicates)`);
}

// 3. Custom Viewport & Sweep / Boundary Math
{
  assert.equal(validateCustomViewportInput({ name: 'Bad', width: '-300', height: '800' }).ok, false);
  assert.equal(validateCustomViewportInput({ name: 'Bad', width: '0', height: '800' }).ok, false);
  assert.equal(validateCustomViewportInput({ name: 'Bad', width: '390.5', height: '800' }).ok, false);
  assert.equal(validateCustomViewportInput({ name: 'Valid', width: '420', height: '880', dpr: '2' }).ok, true);

  const sweepOk = generateWidthSweep({ startWidth: 320, endWidth: 520, stepSize: 50, fixedHeight: 800 });
  assert.equal(sweepOk.ok, true);
  assert.equal(sweepOk.items.length, 5);

  assert.equal(generateWidthSweep({ startWidth: 800, endWidth: 320, stepSize: 20, fixedHeight: 800 }).ok, false);
  assert.equal(generateWidthSweep({ startWidth: 320, endWidth: 600, stepSize: 0, fixedHeight: 800 }).ok, false);
  assert.equal(generateWidthSweep({ startWidth: 300, endWidth: 2000, stepSize: 5, fixedHeight: 800 }).ok, false);

  const bounds = generateBreakpointBoundaries('768, 1024', 840);
  assert.equal(bounds.ok, true);
  assert.deepEqual(
    bounds.items.map((x) => x.width),
    [767, 768, 769, 1023, 1024, 1025]
  );
  console.log('✓ Custom viewport validation, width sweep, and ±1px boundary checks passed');
}

// 4. Known frame-blocking host detection (honest embedding diagnostics)
{
  const yt = getEmbeddingRestrictionNotice({
    hostname: 'www.youtube.com',
    isLocalhost: false,
    isPrivateLan: false
  });
  assert.ok(yt && /YouTube/.test(yt.host));
  assert.ok(yt.message.includes('X-Frame-Options') || yt.message.includes('frame-ancestors'));

  assert.equal(
    getEmbeddingRestrictionNotice({ hostname: 'localhost', isLocalhost: true, isPrivateLan: false }),
    null
  );
  assert.equal(
    getEmbeddingRestrictionNotice({
      hostname: 'en.wikipedia.org',
      isLocalhost: false,
      isPrivateLan: false
    }),
    null
  );
  // Mixed content: http target inside https app is deterministically blocked…
  const httpSite = validateTargetUrl('http://boumanautos.nl.domainpreview.nl/', { appProtocol: 'https:' });
  assert.equal(isMixedContentBlocked(httpSite, 'https:'), true);
  // …but not when the app itself is served over http, and never for localhost.
  assert.equal(isMixedContentBlocked(httpSite, 'http:'), false);
  const local = validateTargetUrl('http://localhost:3000', { appProtocol: 'https:' });
  assert.equal(isMixedContentBlocked(local, 'https:'), false);
  const httpsSite = validateTargetUrl('https://example.com', { appProtocol: 'https:' });
  assert.equal(isMixedContentBlocked(httpsSite, 'https:'), false);

  // Sandbox policies never grant top navigation or downloads.
  for (const policy of Object.values(SANDBOX_POLICIES)) {
    assert.ok(!/allow-top-navigation|allow-downloads/.test(policy));
  }
  console.log('✓ Frame-blocking detection, mixed-content rules, and sandbox policy guards passed');
}

// 5. Storage Corruption & Quota/Blocked Storage Resilience
{
  bootstrapDom.window.localStorage.setItem('bpd_corrupted_test', '{broken-json');
  const recovered = safeReadStorage('bpd_corrupted_test', ['fallback']);
  assert.deepEqual(recovered.value, ['fallback']);
  assert.ok(recovered.error);

  const loaded = loadAllStoredState();
  assert.equal(loaded.storageAvailable, true);
  assert.ok(Array.isArray(loaded.collections) && loaded.collections.length >= 4);
  console.log('✓ Local storage schema & corrupted JSON recovery checks passed');
}

// 6. Share Hash Roundtrip & JSON Import Security
{
  const share = createShareLink({
    targetUrl: 'https://example.com',
    layout: 'strip',
    scaleMode: 'fit',
    zoom: 0.6,
    viewports: [
      { name: 'Mobile', width: 390, height: 844, dpr: 3 },
      { name: 'Desktop', width: 1440, height: 900, dpr: null }
    ]
  });
  assert.equal(share.ok, true);
  const hashPart = `#${share.url.split('#')[1]}`;
  const decoded = parseShareHash(hashPart);
  assert.equal(decoded.ok, true);
  assert.equal(decoded.config.layout, 'strip');
  assert.equal(decoded.config.viewports.length, 2);

  const hugeViewports = Array.from({ length: 75 }, (_, i) => ({
    name: `Very Long Custom Breakpoint Preset Name #${i + 1}`,
    width: 320 + i * 10,
    height: 840,
    dpr: 2
  }));
  const hugeShare = createShareLink({
    targetUrl: 'https://example.com/very/long/path/segment',
    layout: 'grid',
    viewports: hugeViewports
  });
  assert.equal(hugeShare.ok, false);
  assert.equal(hugeShare.tooLarge, true);

  const maliciousImport = validateImportedWorkspaceJson(
    JSON.stringify({
      name: 'Evil',
      targetUrl: 'javascript:alert(document.domain)',
      viewports: [{ name: 'Phone', width: 390, height: 844 }]
    })
  );
  assert.equal(maliciousImport.ok, false);
  console.log('✓ Share link round-trip, length cap fallback, and malicious JSON rejection passed\n');
}

// 7. Phase 1 Design Tokens & Light / Dark / System Theme Persistence Checks
{
  const tokensCss = fs.readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
  for (const requiredToken of [
    '--bg: #F5F5F4',
    '--card: #FFFFFF',
    '--side: #FAFAF9',
    '--ink: #1C1917',
    '--mut: #78716C',
    '--line: #E7E5E4',
    '--acc: #FFD500',
    '--onacc: #161200',
    '--accS: #FFF6C2',
    '--accT: #5C4B00',
    '--warn: #C2410C',
    '--warnS: #FFF1E6',
    '--ok: #15803D',
    '--okS: #F0FDF4',
    '--bg: #18181B',
    '--card: #222226',
    '--side: #1B1B1F',
    '--ink: #F4F4F5',
    '--mut: #A1A1AA',
    '--line: #34343A',
    '--accS: #2F2A0B',
    '--accT: #FFE14D',
    '--warn: #FB923C',
    '--warnS: #2E1A0A',
    '--ok: #4ADE80',
    '--okS: #0F2417'
  ]) {
    assert.ok(tokensCss.includes(requiredToken), `Missing exact token definition: ${requiredToken}`);
  }

  globalThis.document = bootstrapDom.window.document;
  assert.equal(resolveEffectiveTheme('light'), 'light');
  assert.equal(resolveEffectiveTheme('dark'), 'dark');
  assert.equal(applyResolvedThemeToDocument('dark'), 'dark');
  assert.equal(bootstrapDom.window.document.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(bootstrapDom.window.document.documentElement.getAttribute('data-theme-mode'), 'dark');

  savePreferences({ theme: 'dark', reducedMotion: false });
  assert.equal(loadAllStoredState().preferences.theme, 'dark');
  savePreferences({ theme: 'system', reducedMotion: false });
  assert.equal(loadAllStoredState().preferences.theme, 'system');
  savePreferences({ theme: 'light', reducedMotion: false });
  assert.equal(loadAllStoredState().preferences.theme, 'light');
  console.log('✓ Phase 1 exact color tokens & Light/Dark/System persistence checks passed\n');
}

// 8. SEO, crawl files and deployment configuration
{
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1] || '';
  const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1] || '';
  assert.ok(title.length >= 30 && title.length <= 65, 'SEO title length');
  assert.ok(description.length >= 120 && description.length <= 175, 'SEO description length');
  assert.ok(html.includes('name="robots" content="index, follow'));
  assert.ok(html.includes('rel="manifest" href="./site.webmanifest"'));
  assert.ok(html.includes('rel="icon" type="image/png"'));
  assert.ok(!html.includes('favicon.svg'));
  assert.ok(html.includes('property="og:title"') && html.includes('name="twitter:card"'));
  assert.ok(html.includes('<noscript>') && html.includes('<h1>'));
  const jsonLd = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.ok((jsonLd['@graph'] || []).some((node) => node['@type'] === 'WebApplication'));
  const manifest = JSON.parse(fs.readFileSync(new URL('../public/site.webmanifest', import.meta.url), 'utf8'));
  assert.equal(manifest.start_url, './');
  assert.ok(fs.existsSync(new URL('../public/robots.txt', import.meta.url)));
  assert.ok(fs.existsSync(new URL('../public/.nojekyll', import.meta.url)));
  assert.ok(fs.statSync(new URL('../public/logo.png', import.meta.url)).size > 20_000);
  assert.ok(fs.existsSync(new URL('../public/favicon-32.png', import.meta.url)));
  assert.ok(fs.existsSync(new URL('../public/icon-192.png', import.meta.url)));
  assert.ok(fs.existsSync(new URL('../public/icon-512.png', import.meta.url)));
  assert.ok(fs.existsSync(new URL('../public/icon-maskable-512.png', import.meta.url)));
  assert.ok(fs.existsSync(new URL('../public/logo-96.png', import.meta.url)));
  assert.equal(manifest.id, './');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons?.some((icon) => icon.sizes === '192x192' && icon.type === 'image/png'));
  assert.ok(manifest.icons?.some((icon) => icon.sizes === '512x512' && icon.type === 'image/png'));
  assert.ok(manifest.icons?.some((icon) => icon.purpose === 'maskable' && icon.type === 'image/png'));
  assert.ok(Array.isArray(manifest.shortcuts) && manifest.shortcuts.length >= 1);

  const sw = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  assert.ok(sw.includes("addEventListener('install'"));
  assert.ok(sw.includes("addEventListener('activate'"));
  assert.ok(sw.includes("addEventListener('fetch'"));
  assert.ok(sw.includes('caches.match'));

  const mainSource = fs.readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
  assert.ok(mainSource.includes('registerServiceWorker'));
  assert.ok(fs.existsSync(new URL('../src/services/installPrompt.js', import.meta.url)));
  assert.ok(fs.existsSync(new URL('../src/hooks/useInstallPrompt.js', import.meta.url)));

  const globalCss = fs.readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
  assert.ok(globalCss.includes('outline: none !important'));
  assert.ok(globalCss.includes('-webkit-tap-highlight-color: transparent'));

  assert.ok(fs.existsSync(new URL('./serve-production.mjs', import.meta.url)));
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.ok(pkg.scripts.dev.includes('serve-production.mjs'));
  assert.ok(pkg.scripts['dev:watch'] === 'vite');
  assert.ok(fs.existsSync(new URL('./generate-sitemap.mjs', import.meta.url)));
  assert.ok(fs.existsSync(new URL('./verify-seo.mjs', import.meta.url)));
  const workflow = fs.readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');
  assert.ok(workflow.includes('scripts/generate-sitemap.mjs'));
  assert.ok(workflow.includes('scripts/verify-seo.mjs'));
  console.log('✓ SEO, PWA installability, offline worker, focus suppression and deployment wiring verified\n');
}

console.log('All verification checks passed!');
