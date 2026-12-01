import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HTML_PATH = path.join(__dirname, 'smoke-app.html');

function parseCliArgs(argv) {
  let host = '127.0.0.1';
  let port = 0;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--host' && argv[i + 1]) {
      host = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--port' && argv[i + 1]) {
      port = Number(argv[i + 1]);
      i += 1;
    }
  }
  return { host, port };
}

const { host, port } = parseCliArgs(process.argv.slice(2));
const useMock = process.env.VITE_USE_MOCK !== 'false';
const templateHtml = await fs.readFile(HTML_PATH, 'utf8');
const renderedHtml = templateHtml.replace(
  'window.__SMOKE_USE_MOCK__ = true;',
  `window.__SMOKE_USE_MOCK__ = ${useMock ? 'true' : 'false'};`,
);

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${host}`);
  const pathname = reqUrl.pathname;

  if (pathname === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (pathname.startsWith('/api/weather')) {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ proxy: 'weather', path: pathname, smoke: true }));
    return;
  }

  if (pathname.startsWith('/api/serpapi')) {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ proxy: 'serpapi', path: pathname, smoke: true }));
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(renderedHtml);
});

server.listen(port, host, () => {
  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  console.log(`Smoke server listening at http://${host}:${actualPort} (useMock=${useMock})`);
});

process.on('SIGINT', () => server.close(() => process.exit(0)));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
