import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve('dist');
const port = Number(process.env.PORT || 5173);
const host = process.env.HOST || '0.0.0.0';
const compressedTypes = new Set([
  '.html',
  '.js',
  '.css',
  '.json',
  '.svg',
  '.xml',
  '.txt',
  '.webmanifest'
]);
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon'
};

function resolveRequest(url) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  } catch {
    return null;
  }
  if (pathname === '/' || pathname.endsWith('/')) pathname += 'index.html';
  const filename = path.resolve(root, `.${pathname}`);
  if (filename !== root && !filename.startsWith(`${root}${path.sep}`)) return null;
  return filename;
}

await stat(path.join(root, 'index.html')).catch(() => {
  console.error('dist/index.html is missing. Run npm run build first.');
  process.exit(1);
});

const server = http.createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  const filename = resolveRequest(request.url || '/');
  if (!filename) {
    response.writeHead(400).end('Bad request');
    return;
  }

  try {
    const data = await readFile(filename);
    const extension = path.extname(filename).toLowerCase();
    const isShell = ['index.html', 'sw.js', 'site.webmanifest', 'robots.txt'].includes(
      path.basename(filename)
    );
    response.setHeader('Content-Type', mimeTypes[extension] || 'application/octet-stream');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Cache-Control', isShell ? 'no-cache' : 'public, max-age=86400');
    if (path.basename(filename) === 'sw.js') {
      response.setHeader('Service-Worker-Allowed', '/');
    }

    const acceptsGzip = /\bgzip\b/.test(request.headers['accept-encoding'] || '');
    if (acceptsGzip && compressedTypes.has(extension) && data.length > 1024) {
      const compressed = zlib.gzipSync(data, { level: 9 });
      response.setHeader('Content-Encoding', 'gzip');
      response.setHeader('Vary', 'Accept-Encoding');
      response.end(request.method === 'HEAD' ? undefined : compressed);
      return;
    }

    response.end(request.method === 'HEAD' ? undefined : data);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
  }
});

server.listen(port, host, () => {
  console.log(`Viewport Lab production preview: http://localhost:${port}/`);
});
