import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { createDurableStatusReader } from './worker.mjs';

const origin = 'https://gabrielteodoro7.github.io';
const path = 'https://status.example/api/v1/kick/status';
const at = '2026-12-24T01:30:00.000Z';
const state = { status:'live', checkedAt:at };
const unknown = { status:'unknown', checkedAt:null };
const store = () => {
  const map = new Map();
  return { get: async key => map.get(key), put: async (key,value) => map.set(key,structuredClone(value)) };
};

test('confirmed status and freshness survive a restart of the shared object', async () => {
  const storage = store();
  let now = Date.parse(at), calls = 0;
  const options = { storage, now:() => now, refresh:async () => {
    calls++;
    return { ...state, checkedAt:new Date(now).toISOString(), extra:'not public' };
  }};
  const first = createDurableStatusReader(options);
  assert.deepEqual(await first(), state);
  now += 59_999;
  const restarted = createDurableStatusReader(options);
  assert.deepEqual(await restarted(), state);
  assert.equal(calls,1);
  now++;
  assert.deepEqual(await restarted(), { status:'live', checkedAt:new Date(now).toISOString() });
  assert.equal(calls,2);
});

test('concurrent refreshes coalesce; expired live followed by failure becomes unknown', async () => {
  let now = Date.parse(at), calls = 0;
  const storage = store();
  const options = { storage, now:() => now, refresh:async () => {
    calls++;
    if (calls>1) throw Error('test detail');
    return state;
  }};
  const read = createDurableStatusReader(options);
  assert.deepEqual(await Promise.all(Array.from({length:16},() => read())), Array(16).fill(state));
  assert.equal(calls,1);
  now += 60_000;
  assert.deepEqual(await read(),unknown);
  now += 14_999;
  assert.deepEqual(await createDurableStatusReader(options)(),unknown);
  assert.equal(calls,2);
  now++;
  assert.deepEqual(await read(),unknown);
  assert.equal(calls,3);
});

test('a failed storage read stops before contacting upstream', async () => {
  let calls = 0;
  const read = createDurableStatusReader({ storage:{ get:async () => { throw Error('store'); } }, refresh:async () => { calls++; return state; } });
  assert.deepEqual(await read(),unknown);
  assert.equal(calls,0);
});

test('a failed storage write suppresses result and backs off in the active object', async () => {
  let now = Date.parse(at), calls = 0;
  const read = createDurableStatusReader({
    storage:{ get:async () => null, put:async () => { throw Error('store'); } },
    refresh:async () => { calls++; return { status:'live', checkedAt:new Date(now).toISOString() }; },
    now:() => now
  });
  assert.deepEqual(await read(),unknown);
  now += 14_999;
  assert.deepEqual(await read(),unknown);
  assert.equal(calls,1);
});

test('router only asks the fixed object, allows the official origin and never forwards input', async () => {
  const seen = [];
  const recent = { status:'live', checkedAt:new Date().toISOString() };
  const env = { KICK_STATUS:{
    idFromName(name){ seen.push(name); return 'only-id'; },
    get(id){ assert.equal(id,'only-id'); return { fetch: async url => {
      seen.push(url);
      return Response.json(recent);
    }}; }
  }};
  const rsp = await worker.fetch(new Request(path,{headers:{Origin:origin}}),env);
  assert.deepEqual(await rsp.json(),recent);
  assert.equal(rsp.headers.get('access-control-allow-origin'),origin);
  assert.equal(rsp.headers.get('cache-control'),'no-store');
  assert.equal(rsp.headers.get('vary'),'Origin');
  assert.equal(seen.length,2);
  assert.equal(seen[0],'souoth');
  assert.equal(typeof seen[1],'string');
  for (const req of [
    new Request(path,{headers:{Origin:'https://unrelated.example'}}),
    new Request(path,{method:'POST'}),
    new Request(path+'?channel=other')
  ]) await worker.fetch(req,env);
  assert.equal(seen.length,2);
});

test('unavailable object returns explicit unknown, not a cached offline or live claim', async () => {
  const rsp = await worker.fetch(new Request(path,{headers:{Origin:origin}}),{});
  assert.deepEqual(await rsp.json(),unknown);
  assert.equal(rsp.status,503);
  assert.equal(rsp.headers.get('retry-after'),'15');
});
