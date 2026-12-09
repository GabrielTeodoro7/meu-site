// Single-host pilot only. Every API attempt must reserve before it is sent.
import { DatabaseSync } from 'node:sqlite';
import { closeSync, lstatSync, openSync } from 'node:fs';
import { isAbsolute, dirname } from 'node:path';

const OPERATIONS = Object.freeze(['answer', 'speech', 'transcribe']);
const SAFE_ID = /^[a-zA-Z0-9_-]{1,64}$/;

function validatePath(path) {
  if (typeof path !== 'string' || !isAbsolute(path)) throw new Error('Expected an absolute quota database path');
  const dir = lstatSync(dirname(path));
  if (!dir.isDirectory() || (dir.mode & 0o077) !== 0) throw new Error('Quota directory must be private');
}

// Invoke explicitly once from private operator tooling, never from app startup.
export function provisionPilotQuota(path) {
  validatePath(path);
  closeSync(openSync(path, 'wx', 0o600));
  const db = new DatabaseSync(path);
  try {
    db.exec('PRAGMA synchronous = FULL; BEGIN IMMEDIATE');
    db.exec("CREATE TABLE quota (scope TEXT NOT NULL, operation TEXT NOT NULL CHECK (operation IN ('answer', 'speech', 'transcribe')), used INTEGER NOT NULL CHECK (used >= 0), PRIMARY KEY (scope, operation)) STRICT; PRAGMA user_version = 1; COMMIT");
  } finally {
    db.close();
  }
}

// resolveMember maps the already-authenticated session to a stable, opaque invitee ID;
// never use the session token, IP address, email or a browser-supplied identifier.
export function openPilotQuota({ path, caps, members, resolveMember } = {}) {
  validatePath(path);
  const file = lstatSync(path);
  if (!file.isFile() || (file.mode & 0o077) !== 0 || file.size === 0) throw new Error('Quota store is not provisioned');
  if (!Array.isArray(members) || members.length < 1 || members.length > 50 ||
      members.some(id => typeof id !== 'string' || !SAFE_ID.test(id)) ||
      typeof resolveMember !== 'function') throw new Error('Invalid pilot membership');
  const allowed = new Set(members);
  const limits = new Map();
  for (const op of OPERATIONS) {
    const limit = caps?.[op];
    if (!limit || !Number.isSafeInteger(limit.global) || !Number.isSafeInteger(limit.perMember) ||
        limit.perMember < 0 || limit.global < limit.perMember || limit.global > 100_000) {
      throw new Error('Explicit pilot caps required for every operation');
    }
    limits.set(op, { global:limit.global, perMember:limit.perMember });
  }

  const db = new DatabaseSync(path, { allowExtension:false });
  try {
    db.exec('PRAGMA synchronous = FULL; PRAGMA busy_timeout = 50');
    if (db.prepare('PRAGMA user_version').get()?.user_version !== 1) throw new Error('Unsupported quota schema');
    const select = db.prepare('SELECT used FROM quota WHERE scope = ? AND operation = ?');
    const charge = db.prepare('INSERT INTO quota (scope, operation, used) VALUES (?, ?, 1) ON CONFLICT(scope, operation) DO UPDATE SET used = used + 1');
    let closed = false;

    async function authorize({ principal, operation } = {}) {
      const limit = limits.get(operation);
      if (!limit?.perMember || !limit.global || closed ||
          typeof principal !== 'string' || !principal || principal.length > 200) return false;
      const member = await resolveMember(principal);
      if (!allowed.has(member) || closed) return false;
      db.exec('BEGIN IMMEDIATE');
      try {
        if ((select.get('*', operation)?.used ?? 0) >= limit.global ||
            (select.get(member, operation)?.used ?? 0) >= limit.perMember) {
          db.exec('ROLLBACK');
          return false;
        }
        charge.run('*', operation);
        charge.run(member, operation);
        db.exec('COMMIT');
        return true;
      } catch (err) {
        try { db.exec('ROLLBACK'); } catch {}
        // Never allow a provider call if the reservation could not be persisted.
        throw err;
      }
    }
    return Object.freeze({ authorize, close() { if (!closed) { closed = true; db.close(); } } });
  } catch (err) {
    db.close();
    throw err;
  }
}
