import test from 'node:test';
import assert from 'node:assert/strict';
import { readKickStatus } from './status.mjs';

const env = { KICK_CLIENT_ID: 'fixture-id', KICK_CLIENT_SECRET: 'fixture-secret' };
const clock = () => new Date('2026-12-23T09:30:00Z');
const at = clock().toISOString();
const token = () => Response.json({ access_token: 'fixture-token', token_type: 'Bearer' });

for (const is_live of [true, false]) {
  test(`maps a boolean status (${is_live}) without copying the response`, async () => {
    const calls = [];
    const fetcher = async (url, options) => {
      calls.push(url);
      assert.equal(options.redirect, 'error');
      assert.ok(options.signal);
      if (calls.length === 1) {
        assert.equal(url, 'https://id.kick.com/oauth/token');
        assert.equal(options.method, 'POST');
        assert.deepEqual(Object.fromEntries(options.body), {
          grant_type: 'client_credentials',
          client_id: env.KICK_CLIENT_ID,
          client_secret: env.KICK_CLIENT_SECRET
        });
        return token();
      }
      assert.equal(url, 'https://api.kick.com/public/v1/channels?slug=souoth');
      assert.equal(options.headers.Authorization, 'Bearer fixture-token');
      return Response.json({ data: [{ slug: 'souoth', stream: { is_live, key: 'never-forward', viewer_count: 42 } }] });
    };
    const value = await readKickStatus({ env, fetcher, clock });
    assert.equal(calls.length, 2);
    assert.deepEqual(value, { status: is_live ? 'live' : 'offline', checkedAt: at });
  });
}

test('does not make requests when a credential is absent', async () => {
  let called = false;
  const value = await readKickStatus({
    env: { KICK_CLIENT_ID: 'fixture-id' },
    clock,
    fetcher: async () => { called = true; }
  });
  assert.equal(called, false);
  assert.deepEqual(value, { status: 'unknown', checkedAt: null });
});

for (const [label, payload] of [
  ['omitted channel', { data: [] }],
  ['ambiguous result', { data: [{ slug: 'souoth', stream: { is_live: true } }, { slug: 'souoth', stream: { is_live: false } }] }],
  ['wrong channel', { data: [{ slug: 'other', stream: { is_live: true } }] }],
  ['invalid field', { data: [{ slug: 'souoth', stream: { is_live: 'false' } }] }]
]) {
  test(`returns unknown for ${label}`, async () => {
    let count = 0;
    const fetcher = async () => ++count === 1 ? token() : Response.json(payload);
    assert.deepEqual(await readKickStatus({ env, fetcher, clock }), { status: 'unknown', checkedAt: null });
  });
}

test('failed token request does not proceed to the second host', async () => {
  let count = 0;
  const fetcher = async () => { count++; return new Response(null, { status: 401 }); };
  assert.deepEqual(await readKickStatus({ env, fetcher, clock }), { status: 'unknown', checkedAt: null });
  assert.equal(count, 1);
});

for (const [label, failure] of [
  ['rate limit', () => new Response(null, { status: 429 })],
  ['unreadable JSON', () => new Response('not json')],
  ['timeout', () => { throw new DOMException('fixture error', 'TimeoutError'); }]
]) {
  test(`returns unknown on ${label}`, async () => {
    let count = 0;
    const fetcher = async () => ++count === 1 ? token() : failure();
    assert.deepEqual(await readKickStatus({ env, fetcher, clock }), { status: 'unknown', checkedAt: null });
  });
}
