import test from 'node:test';
import assert from 'node:assert/strict';
import { createKickStatusReader } from './cache.mjs';

const stamp = new Date('2026-12-23T12:48:00Z').toISOString();
const online = { status: 'live', checkedAt: stamp };
const unavailable = { status: 'unknown', checkedAt: null };

test('concurrent callers share a single refresh and receive only the public fields', async () => {
  let finish;
  let calls = 0;
  const refresh = new Promise(resolve => { finish = resolve; });
  const read = createKickStatusReader({ now: () => 0, refresh: () => { calls++; return refresh; } });
  const requests = Array.from({ length: 20 }, () => read());
  finish({ ...online, token: 'synthetic-secret' });
  for (const status of await Promise.all(requests)) {
    assert.deepEqual(status, online);
    assert.ok(Object.isFrozen(status));
  }
  assert.equal(calls, 1);
});

test('reuses confirmed status until TTL, then refreshes rather than serving old live status', async () => {
  let now = 0;
  let calls = 0;
  const read = createKickStatusReader({
    now: () => now,
    refresh: async () => ++calls === 1 ? online : { status: 'offline', checkedAt: stamp }
  });
  assert.deepEqual(await read(), online);
  now = 59_999;
  assert.deepEqual(await read(), online);
  assert.equal(calls, 1);
  now = 60_000;
  assert.deepEqual(await read(), { status: 'offline', checkedAt: stamp });
  assert.equal(calls, 2);
});

test('errors yield unknown instead of an expired status, with a brief retry delay', async () => {
  let now = 0;
  let calls = 0;
  const read = createKickStatusReader({
    now: () => now,
    refresh: async () => { if (++calls === 2) throw Error('synthetic response'); return online; }
  });
  assert.deepEqual(await read(), online);
  now = 60_000;
  assert.deepEqual(await read(), unavailable);
  now = 74_999;
  assert.deepEqual(await read(), unavailable);
  assert.equal(calls, 2);
  now = 75_000;
  assert.deepEqual(await read(), online);
  assert.equal(calls, 3);
});

test('does not accept malformed confirmed timestamps', async () => {
  const read = createKickStatusReader({
    now: () => 0,
    refresh: async () => ({ status: 'live', checkedAt: 'not-a-date' })
  });
  assert.deepEqual(await read(), unavailable);
});
