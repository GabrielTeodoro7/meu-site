import assert from 'node:assert/strict';
import test from 'node:test';
import {resolveBadge} from '../../kick-status-display.mjs';
const now=Date.parse('2026-12-25T13:30:00.000Z');
const checked=ms=>new Date(now+ms).toISOString();
test('live and offline expire from the time of the actual KICK check',()=>{
  for(const status of ['live','offline']){
    assert.deepEqual(resolveBadge({status,checkedAt:checked(-40_000)},now),{status,expiresAt:now+20_000});
    assert.equal(resolveBadge({status,checkedAt:checked(-60_000)},now).status,'unknown');
  }
});
test('missing, unknown, malformed or implausibly future data cannot produce a badge',()=>{
  for(const data of [null,[],{status:'unknown',checkedAt:checked(0)},{status:'false',checkedAt:checked(0)},
    {status:'live',checkedAt:checked(6000)},{status:'live',checkedAt:'not available'},
    {status:'offline',checkedAt:null},{status:'live',checkedAt:true}]){
    assert.deepEqual(resolveBadge(data,now),{status:'unknown',expiresAt:null});
  }
});
test('small clock skew cannot extend the server freshness budget',()=>{
  assert.deepEqual(resolveBadge({status:'live',checkedAt:checked(4000)},now),{status:'live',expiresAt:now+60_000});
});
