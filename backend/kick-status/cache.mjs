import { performance } from 'node:perf_hooks';
import { readKickStatus } from './status.mjs';

const unavailable = Object.freeze({ status: 'unknown', checkedAt: null });

function publicStatus(value) {
  if ((value?.status !== 'live' && value?.status !== 'offline') ||
      typeof value.checkedAt !== 'string' || !Number.isFinite(Date.parse(value.checkedAt))) {
    return unavailable;
  }
  return Object.freeze({ status: value.status, checkedAt: value.checkedAt });
}

// Keep one reader per process. All callers wait for the same refresh on expiry.
export function createKickStatusReader({ refresh = readKickStatus, now = () => performance.now() } = {}) {
  let cached = unavailable;
  let until = -Infinity;
  let pending;

  return function read() {
    if (now() < until) return Promise.resolve(cached);
    if (!pending) {
      pending = Promise.resolve().then(refresh).then(publicStatus)
        .catch(() => unavailable)
        .then(result => {
          cached = result;
          until = now() + (result.status === 'unknown' ? 15_000 : 60_000);
          return result;
        }).finally(() => { pending = undefined; });
    }
    return pending;
  };
}
