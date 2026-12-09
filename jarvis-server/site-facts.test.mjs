import assert from 'node:assert/strict';
import {test} from 'node:test';
import {summarizePublicFacts,getPublicFacts} from './site-facts.mjs';

test('uses a confirmed timezone and never converts elapsed time into live status', () => {
  const now=Date.parse('2026-12-08T22:00:00Z');
  assert.deepEqual(summarizePublicFacts({nextLive:{date:'2026-12-08T22:15:00'}},null,now).schedule,{status:'not_announced'});
  assert.deepEqual(summarizePublicFacts({nextLive:{date:'2026-12-08T19:00:00-03:00'}},null,now).schedule,{status:'previous_time_passed'});
  const known=summarizePublicFacts({nextLive:{date:'2026-12-08T20:15:00-03:00',title:'Live anunciada'}},null,now);
  assert.equal(known.schedule.status,'announced');
  assert.match(known.schedule.timeBrasilia,/20:15/);
});
test('retains only brief public metadata, with no external links or private/body fields', () => {
  const config={channels:{tiktok:'https://www.tiktok.com/@public',twitch:'https://twitch.tv.lookalike.invalid/a'},videos:[{title:'Clip',url:'https://www.tiktok.com/something',secret:'not returned'}]};
  const p=[{title:' Resenha\n pública ',text:'not returned',token:'not returned'},...Array(5).fill({title:'a'.repeat(180)})];
  const facts=summarizePublicFacts(config,p);
  assert.deepEqual(facts.channels,['tiktok']);
  assert.deepEqual(facts.recentClipTitles,['Clip']);
  assert.equal(facts.recentResenhaTitles.length,3);
  assert.equal(facts.recentResenhaTitles[1].length,100);
  assert(!JSON.stringify(facts).includes('https:'));
  assert(!JSON.stringify(facts).includes('not returned'));
});
test('reads the local published snapshot only',async()=>{
  const f=await getPublicFacts();
  assert(Array.isArray(f.channels));
  assert(['unavailable','not_announced','previous_time_passed','announced'].includes(f.schedule.status));
});
