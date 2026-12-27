// Tiny static server for game/. Run `npm start`, then open the printed address.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../game', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };

export const serve = (port = 0, host = '127.0.0.1') => new Promise(ready => {
  const server = http.createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (path.endsWith('/')) path += 'index.html';
      const file = normalize(join(root, path));
      if (!file.startsWith(root + sep)) throw new Error('outside root');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(body);
    } catch {
      res.writeHead(404).end('Not found');
    }
  }).listen(port, host, () => ready(server));
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // 0.0.0.0 so a phone on the same Wi-Fi can open it too
  const server = await serve(+process.env.PORT || 8080, '0.0.0.0');
  console.log(`Stadium Stompers: http://localhost:${server.address().port} (or this computer's Wi-Fi address from a phone)`);
}
