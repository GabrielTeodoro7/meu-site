import { readKickStatus } from './status.mjs';

const PATH = '/api/v1/kick/status';
const SITE_ORIGIN = 'https://gabrielteodoro7.github.io';
const KEY = 'status-v1';
const UNKNOWN = Object.freeze({ status:'unknown', checkedAt:null });
const TTL = 60_000;
const RETRY = 15_000;

function confirmed(value, now) {
  if (value?.status !== 'live' && value?.status !== 'offline') return UNKNOWN;
  const timestamp = typeof value.checkedAt === 'string' ? Date.parse(value.checkedAt) : NaN;
  if (!Number.isFinite(timestamp) || timestamp > now || now - timestamp >= TTL) return UNKNOWN;
  return { status:value.status, checkedAt:new Date(timestamp).toISOString() };
}

// A single named Durable Object serializes refreshes for the one authorized channel.
// Persist expiry, including the retry delay, across object restarts.
export function createDurableStatusReader({ storage, refresh, now = Date.now }) {
  let pending, holdUntil = -Infinity;
  async function current() {
    try {
      const saved = await storage.get(KEY);
      const t = now();
      if (saved && Number.isFinite(saved.savedAt) && t >= saved.savedAt) {
        const life = saved.result?.status === 'unknown' ? RETRY : TTL;
        if (t - saved.savedAt < life) {
          const result = confirmed(saved.result,t);
          if (result.status !== 'unknown' || life === RETRY) return result;
        }
      }

      const incoming = await Promise.resolve().then(refresh).catch(() => UNKNOWN);
      const savedAt = now();
      const result = confirmed(incoming,savedAt);
      await storage.put(KEY, { savedAt, result });
      return result;
    } catch {
      holdUntil = now() + RETRY;
      return UNKNOWN;
    }
  }
  return function read() {
    if (now() < holdUntil) return Promise.resolve(UNKNOWN);
    pending ??= current().finally(() => { pending = undefined; });
    return pending;
  };
}

function respond(payload, status, origin = null, headers = {}) {
  return Response.json(payload, { status, headers:{
    'Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff',
    Vary:'Origin',
    ...(origin === SITE_ORIGIN ? { 'Access-Control-Allow-Origin':SITE_ORIGIN } : {}),
    ...headers
  }});
}

function statusResponse(result, origin) {
  return result.status === 'unknown'
    ? respond(UNKNOWN,503,origin,{ 'Retry-After':'15' })
    : respond(result,200,origin);
}

export class KickStatus {
  constructor(ctx,env) {
    this.read = createDurableStatusReader({ storage:ctx.storage, refresh:() => readKickStatus({ env }) });
  }

  async fetch() {
    return statusResponse(await this.read());
  }
}

export default {
  async fetch(request,env) {
    const origin = request.headers.get('Origin');
    if (origin && origin !== SITE_ORIGIN) return respond({ error:'forbidden_origin' },403);
    const url = new URL(request.url);
    if (url.pathname !== PATH || url.search) return respond({ error:'not_found' },404,origin);
    if (request.method !== 'GET') return respond({ error:'method_not_allowed' },405,origin,{ Allow:'GET' });
    try {
      const object = env.KICK_STATUS.get(env.KICK_STATUS.idFromName('souoth'));
      const response = await object.fetch('https://internal.invalid/');
      if (!response.ok) return statusResponse(UNKNOWN,origin);
      return statusResponse(confirmed(await response.json(), Date.now()),origin);
    } catch {
      return statusResponse(UNKNOWN,origin);
    }
  }
};
