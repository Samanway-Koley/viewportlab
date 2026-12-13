import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Generates the absolute sitemap and deploy-time SEO URLs after `vite build`.
 *
 * Usage:
 *   SITE_URL="https://<owner>.github.io/<repository>" node scripts/generate-sitemap.mjs
 *
 * SITE_URL must be the public site root, without a trailing slash. When it is
 * missing the script stops without touching the build, so local builds can
 * still be previewed safely.
 */
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const rawSiteUrl = process.env.SITE_URL?.trim();

if (!rawSiteUrl) {
  console.error(
    'SITE_URL is required, for example: SITE_URL="https://samanway-koley.github.io/viewportlab/" node scripts/generate-sitemap.mjs'
  );
  process.exit(1);
}

let siteUrl;
try {
  siteUrl = new URL(rawSiteUrl).href.replace(/\/+$/, '');
} catch {
  console.error(`SITE_URL is not a valid absolute URL: ${rawSiteUrl}`);
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;

await writeFile(path.join(dist, 'sitemap.xml'), sitemap, 'utf8');

// Keep robots.txt actionable with the real deployed sitemap URL.
const robotsPath = path.join(dist, 'robots.txt');
const robots = `${(
  await readFile(robotsPath, 'utf8').catch(() => 'User-agent: *\nAllow: /\n')
).trim()}\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
await writeFile(robotsPath, robots, 'utf8');

// Upgrade the relative canonical and social URLs to absolute URLs for crawlers.
const indexPath = path.join(dist, 'index.html');
const html = await readFile(indexPath, 'utf8');
const absoluteHtml = html
  .replace(
    '<link rel="manifest" href="./site.webmanifest" />',
    `<link rel="canonical" href="${siteUrl}/" />\n    <link rel="manifest" href="./site.webmanifest" />`
  )
  .replaceAll('content="./logo.png"', `content="${siteUrl}/logo.png"`)
  .replace('<meta property="og:url" content="./" />', `<meta property="og:url" content="${siteUrl}/" />`)
  .replace('"url":"./"', `"url":"${siteUrl}/"`)
  .replaceAll('"url": "./"', `"url": "${siteUrl}/"`)
  .replaceAll('"image": "./logo.png"', `"image": "${siteUrl}/logo.png"`);

await writeFile(indexPath, absoluteHtml, 'utf8');
console.log(`SEO files written for ${siteUrl}/`);
