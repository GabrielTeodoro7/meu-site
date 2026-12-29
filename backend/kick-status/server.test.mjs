import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createKickStatusServer } from './server.mjs';

const path = '/api/v1/kick/status';
const at = '2026-12-24T00:00:00.000Z';

async function fixture(t, refresh) {
  const server = createKickStatusServer({ refresh });
  server.listen(0, '127.0.0.1');
  t.after(() => {
    server.closeAllConnections();
    return new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  });
  await once(server, 'listening');
  return (resource = path, init) => fetch('http://127.0.0.1:' + server.address().port + resource, init);
}

test('concurrent GETs reuse one lookup and expose only confirmed public fields', async t => {
  let calls = 0;
  const request = await fixture(t, async () => {
    calls++;
    return { status:'live', checkedAt:at, extra:'not public' };
  });
  const responses = await Promise.all(Array.from({ length:8 }, () => request()));
  for (const response of responses) {
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.match(response.headers.get('content-type'), /^application\/json/);
    assert.deepEqual(await response.json(), { status:'live', checkedAt:at });
  }
  assert.equal(calls, 1);
});

test('provider failure is temporary and never reported as offline', async t => {
  const request = await fixture(t, async () => { throw Error('private fixture detail'); });
  const response = await request();
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('retry-after'), '15');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), { status:'unknown', checkedAt:null });
});

test('unsupported paths, methods and query parameters do not call the provider', async t => {
  let calls = 0;
  const request = await fixture(t, async () => { calls++; });
  const responses = await Promise.all([request('/'), request(path, { method:'POST' }), request(path+'?channel=other')]);
  assert.deepEqual(responses.map(response => response.status), [404, 405, 404]);
  assert.equal(responses[1].headers.get('allow'), 'GET');
  await Promise.all(responses.map(response => response.json()));
  assert.equal(calls, 0);
});
