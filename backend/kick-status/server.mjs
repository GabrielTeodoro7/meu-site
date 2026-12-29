import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { createKickStatusReader } from './cache.mjs';

const path = '/api/v1/kick/status';

function send(response, status, payload, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers
  });
  response.end(JSON.stringify(payload));
}

export function createKickStatusServer({ refresh } = {}) {
  const read = createKickStatusReader({ refresh });
  return createServer(async (request, response) => {
    if (request.url !== path) {
      send(response, 404, { error:'not_found' });
      return;
    }
    if (request.method !== 'GET') {
      send(response, 405, { error:'method_not_allowed' }, { Allow:'GET' });
      return;
    }
    const result = await read();
    if (result.status === 'unknown') {
      send(response, 503, result, { 'Retry-After':'15' });
      return;
    }
    send(response, 200, result);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 8787);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('PORT deve ser um inteiro de 1 a 65535.');
    process.exitCode = 1;
  } else {
    createKickStatusServer().listen(port, '127.0.0.1', () => {
      console.log('KICK status: http://127.0.0.1:' + port + path);
    });
  }
}
