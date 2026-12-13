import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const read = (name) => readFile(path.join(dist, name), 'utf8');

const [html, robots, manifest, sitemap] = await Promise.all([
  read('index.html'),
  read('robots.txt'),
  read('site.webmanifest'),
  read('sitemap.xml')
]);

const title = html.match(/<title>([^<]+)<\/title>/)?.[1] || '';
const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1] || '';

assert(title.length >= 30 && title.length <= 65, `Title should be 30–65 characters, got ${title.length}`);
assert(
  description.length >= 120 && description.length <= 175,
  `Meta description should be 120–175 characters, got ${description.length}`
);
assert.match(html, /<meta name="robots" content="index, follow/);
assert.match(html, /<link rel="canonical" href="https?:\/\/[^"]+\/" \/>/);
assert.match(html, /<link rel="manifest" href="\.\/site\.webmanifest" \/>/);
assert.match(html, /<meta property="og:title"/);
assert.match(html, /<meta property="og:url" content="https?:\/\/[^"]+" \/>/);
assert.match(html, /<meta property="og:image" content="https?:\/\/[^"]+\/logo\.png"/);
assert.match(html, /<meta name="twitter:card" content="summary_large_image"/);
assert.match(html, /<h1>Viewport Lab — Responsive Website Tester<\/h1>/);
assert.match(html, /<noscript>/);

const jsonLdBlock = html.match(
  /<script type="application\/ld\+json">([\s\S]*?)<\/script>/
)?.[1];
assert(jsonLdBlock, 'Missing JSON-LD structured data');
const structuredData = JSON.parse(jsonLdBlock);
const graph = structuredData['@graph'] || [structuredData];
const webApp = graph.find((node) => node['@type'] === 'WebApplication');
assert(webApp, 'Missing WebApplication structured data');
assert.equal(webApp.isAccessibleForFree, true);
assert.equal(webApp.offers?.price, '0');
assert(webApp.featureList?.length >= 5, 'Structured data should list product features');
assert.match(webApp.url, /^https?:\/\/.+\/$/);
assert.match(webApp.image, /^https?:\/\/.+\/logo\.png$/);

const canonical = html.match(/<link rel="canonical" href="([^"]+)" \/>/)?.[1];
assert(canonical, 'Canonical URL missing');
const siteRoot = canonical.replace(/\/$/, '');
assert(sitemap.includes(`<loc>${siteRoot}/</loc>`), 'Sitemap URL must match the canonical URL');
assert.match(robots, /^User-agent: \*/m);
assert(robots.includes(`Sitemap: ${siteRoot}/sitemap.xml`), 'robots.txt must point to the generated sitemap');
const manifestData = JSON.parse(manifest);
assert.equal(manifestData.start_url, './');
assert(manifestData.icons?.some((icon) => icon.src === './icon-192.png' && icon.type === 'image/png'));
assert(manifestData.icons?.some((icon) => icon.src === './icon-512.png' && icon.type === 'image/png'));
assert(manifestData.icons?.some((icon) => icon.src === './icon-maskable-512.png' && icon.purpose === 'maskable'));

await Promise.all([
  'logo.png', 'favicon-32.png', 'apple-touch-icon.png',
  'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'logo-96.png', 'sw.js', 'robots.txt'
].map((file) => access(path.join(dist, file))));
console.log('✓ SEO metadata, structured data, sitemap, robots, manifest and social image verified');
