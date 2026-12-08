import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createJarvisHandler } from './http-gateway.mjs';

const origin = 'https://example.test';
const exampleId = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
function setup(options = {}) {
  const calls = [];
  const adapter = {
    configured: () => options.enabled !== false,
    answer: async (principal, question) => {
      calls.push([principal,question]);
      return {text:'Olá!', action:{href:options.href || '#aovivo'}, voiceId:exampleId};
    },
    speech: async (principal, id) => {
      calls.push([principal,id]);
      return {bytes:new Uint8Array([1,2,3])};
    },
  };
  const handle = createJarvisHandler({origin,adapter,identify:() => options.anonymous ? null : 'bound-session'});
  const req = (route,data,override = {}) => new Request(origin+'/api/jarvis/'+route,{
    method:'POST', headers:{origin,'content-type':'application/json','x-gt-jarvis-consent':'1',...override}, body:JSON.stringify(data)
  });
  return {handle,req,calls};
}
test('requires same origin, consent, configured adapter and authenticated session', async () => {
  let {handle,req,calls}=setup();
  assert.equal((await handle(req('chat',{question:'Oi'},{origin:'https://other.test'}))).status,403);
  assert.equal((await handle(req('chat',{question:'Oi'},{'x-gt-jarvis-consent':'0'}))).status,403);
  assert.deepEqual(calls,[]);
  ({handle,req,calls}=setup({anonymous:true}));
  assert.equal((await handle(req('chat',{question:'Oi',principal:'spoof'}))).status,401);
  assert.deepEqual(calls,[]);
  ({handle,req,calls}=setup({enabled:false}));
  assert.equal((await handle(req('chat',{question:'Oi'}))).status,503);
  assert.deepEqual(calls,[]);
});
test('caps request size and returns only a known action and the bound audio id', async () => {
  const {handle,req,calls}=setup({href:'https://another.test'});
  assert.equal((await handle(req('chat',{question:'a'.repeat(3000)}))).status,400);
  assert.equal((await handle(req('chat',{question:'a'.repeat(161)}))).status,400);
  const r=await handle(req('chat',{question:'Oi',principal:'spoof'}));
  assert.equal(r.headers.get('cache-control'),'no-store');
  assert.deepEqual(await r.json(),{text:'Olá!',action:null,replyId:exampleId});
  assert.deepEqual(calls,[['bound-session','Oi']]);
  const sound=await handle(req('voice',{replyId:exampleId,text:'ignored'}));
  assert.equal(sound.headers.get('content-type'),'audio/mpeg');
  assert.deepEqual(Array.from(new Uint8Array(await sound.arrayBuffer())),[1,2,3]);
  assert.deepEqual(calls.at(-1),['bound-session',exampleId]);
});

test('transcription has separate audio limits and never trusts a supplied principal', async () => {
  let received;
  const handle = createJarvisHandler({origin,identify:() => 'bound-session',adapter:{
    configured:() => true,
    transcribe:async (...args) => { received=args; return {text:'Onde está o Arcade?'}; },
  }});
  function audio(type,bytes,consent = '1') {
    return new Request(origin+'/api/jarvis/transcribe',{method:'POST',
      headers:{origin,'content-type':type,'x-gt-jarvis-consent':consent},body:bytes});
  }
  assert.equal((await handle(audio('audio/webm',new Uint8Array(12),'0'))).status,403);
  assert.equal((await handle(audio('text/plain',new Uint8Array(12)))).status,415);
  assert.equal((await handle(audio('audio/webm',new Uint8Array(256*1024+1)))).status,400);
  assert.equal(received,undefined);
  const r=await handle(audio('audio/webm;codecs=opus',new Uint8Array(12)));
  assert.equal(r.status,200);
  assert.deepEqual(await r.json(),{text:'Onde está o Arcade?'});
  assert.equal(received[0],'bound-session');
  assert.equal(received[2],'audio/webm');
});
