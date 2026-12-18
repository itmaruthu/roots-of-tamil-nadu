#!/usr/bin/env node
// Local static server for dist/ with the same security headers as production.
// Usage: npm run serve  (PORT=8080 by default). For local testing only.
import { gzip, brotliCompress, constants } from 'node:zlib';
import { promisify } from 'node:util';
const compress = promisify(gzip);
const brotli = promisify(brotliCompress);
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../dist', import.meta.url));
const PORT = Number(process.env.PORT || 8080);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
};

const headerFile = await readFile(join(ROOT, '_headers'), 'utf8').catch(() => '');
const globalHeaders = Object.fromEntries(headerFile.split('\n\n')[0].split('\n')
  .filter((l) => /^\s+\S+:/.test(l)).map((l) => l.trim().split(/:\s(.+)/).slice(0, 2)));
delete globalHeaders['Strict-Transport-Security']; // not meaningful on http://localhost

// WebKit upgrades even same-origin loopback assets when this directive is present.
// Keep the production files untouched and strip just the upgrade on HTTP localhost.
const localPolicy = text => text.replaceAll('; upgrade-insecure-requests','');
if (globalHeaders['Content-Security-Policy']) globalHeaders['Content-Security-Policy']=localPolicy(globalHeaders['Content-Security-Policy']);

createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
    const url = new URL(req.url, 'http://localhost');
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '');
    let file = join(ROOT, path);
    if (!file.startsWith(ROOT + sep) && file !== ROOT) { res.writeHead(403).end(); return; } // path traversal guard
    if ((await stat(file).catch(() => null))?.isDirectory()) file = join(file, 'index.html');
    let body = await readFile(file).catch(() => null);
    if (!body) {
      res.writeHead(404, { 'Content-Type': TYPES['.html'], ...globalHeaders });
      res.end(await readFile(join(ROOT, '404.html')).catch(() => 'Not found'));
      return;
    }
    if (extname(file) === '.html') body=Buffer.from(localPolicy(body.toString()));
    const headers = { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', ...globalHeaders };
    let payload = body;
    if (body.length > 1024 && /\.(html|css|js|json|svg|xml|txt)$/.test(file)) {
      headers.Vary = 'Accept-Encoding';
      if (/(?:^|,)\s*br\s*(?:,|$)/i.test(req.headers['accept-encoding'] || '')) {
        headers['Content-Encoding']='br';
        payload=await brotli(body,{params:{[constants.BROTLI_PARAM_QUALITY]:4}});
      } else if (/(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding'] || '')) {
        headers['Content-Encoding'] = 'gzip';
        payload = await compress(body, { level: 4 });
      }
    }
    res.writeHead(200, { ...headers, 'Content-Length': payload.length });
    res.end(req.method === 'HEAD' ? undefined : payload);
  } catch (err) {
    res.writeHead(req.url && err instanceof URIError ? 400 : 500).end();
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Serving dist/ at http://localhost:${PORT}`));
