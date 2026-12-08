import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { openPilotQuota, provisionPilotQuota } from './pilot-quota.mjs';
import { createJarvisOpenAI } from './openai-adapter.mjs';

const run = promisify(execFile);
const caps = {answer:{global:3,perMember:2},speech:{global:1,perMember:1},transcribe:{global:0,perMember:0}};
const settings = path => ({path,caps,members:['member-a','member-b'],
  resolveMember: session => ({ a1:'member-a', a2:'member-a', b1:'member-b' })[session]});
const fixture = t => {
  const directory = mkdtempSync(join(tmpdir(), 'gt-pilot-'));
  t.after(() => rmSync(directory, { recursive:true, force:true }));
  return join(directory, 'private.sqlite');
};
const authorize = (quota, principal, operation = 'answer') => quota.authorize({principal, operation});

test('restart and session rotation do not reset atomic global/member allowances', async t => {
  const path = fixture(t);
  provisionPilotQuota(path);
  assert.throws(() => provisionPilotQuota(path));
  const first = openPilotQuota(settings(path));
  try {
    assert.equal(await authorize(first,'a1'),true);
    assert.equal(await authorize(first,'a1'),true);
    assert.equal(await authorize(first,'a2'),false);
    assert.equal(await authorize(first,'member-b'),false);
    assert.equal(await authorize(first,'b1','transcribe'),false);
    assert.equal(await authorize(first,'b1','speech'),true);
  } finally { first.close(); }
  const second = openPilotQuota(settings(path));
  try {
    assert.equal(await authorize(second,'a2'),false);
    assert.equal(await authorize(second,'b1'),true);
    assert.equal(await authorize(second,'b1'),false);
    assert.equal(await authorize(second,'b1','speech'),false);
    assert.equal(await authorize(second,'b1','unknown'),false);
  } finally { second.close(); }
});

test('missing and empty stores or invalid limits cannot silently start a fresh budget', t => {
  const path = fixture(t);
  assert.throws(() => openPilotQuota(settings(path)));
  writeFileSync(path,'',{mode:0o600});
  assert.throws(() => openPilotQuota(settings(path)),/not provisioned/);
  const path2 = fixture(t);
  provisionPilotQuota(path2);
  assert.throws(() => openPilotQuota({...settings(path2),caps:{answer:caps.answer}}),/Explicit pilot caps/);
  assert.throws(() => openPilotQuota({...settings(path2),members:['*']}),/membership/);
});

test('database contention fails closed, including through the real adapter (no provider call)', async t => {
  const path = fixture(t);
  provisionPilotQuota(path);
  const budget = openPilotQuota(settings(path));
  const lock = new DatabaseSync(path);
  let calls = 0;
  const fake = createJarvisOpenAI({
    env:{ GT_JARVIS_OPENAI_ENABLED:'true', OPENAI_API_KEY:'never-sent' },
    authorize:budget.authorize,
    fetchImpl:async () => { calls++; throw new Error('fixture'); },
  });
  try {
    await assert.rejects(fake.answer('not-a-session','Oi'),{code:'forbidden'});
    lock.exec('BEGIN IMMEDIATE');
    await assert.rejects(fake.answer('a1','Oi'),{code:'authorization_unavailable'});
    assert.equal(calls,0);
    lock.exec('ROLLBACK');
    await assert.rejects(fake.answer('a1','Oi'),{code:'provider_unavailable'});
    assert.equal(calls,1);
    assert.equal(await authorize(budget,'a1'),true);
    assert.equal(await authorize(budget,'a1'),false);
  } finally { lock.close(); budget.close(); }
});

test('two worker processes using the same database cannot each spend the final slot', async t => {
  const path = fixture(t);
  provisionPilotQuota(path);
  const url = new URL('./pilot-quota.mjs', import.meta.url).href;
  const code = [
    'import {openPilotQuota} from '+JSON.stringify(url),
    'const caps=Object.fromEntries(["answer","speech","transcribe"].map(id=>[id,{global:1,perMember:1}]))',
    'const q=openPilotQuota({path:process.argv[1],caps,members:["a","b"],resolveMember:x=>x})',
    'try {console.log(await q.authorize({principal:process.argv[2],operation:"answer"}))} finally {q.close()}',
  ].join(';\n');
  const results = await Promise.all(['a','b'].map(id =>
    run(process.execPath,['--input-type=module','-e',code,path,id],{timeout:3000})));
  assert.deepEqual(results.map(r=>r.stdout.trim()).sort(),['false','true']);
});
