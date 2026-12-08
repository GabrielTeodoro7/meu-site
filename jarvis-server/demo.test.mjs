import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startDemo } from './demo.mjs';

test('the loopback rehearsal exercises authenticated chat, speech and transcription without OpenAI', async () => {
  const demo = await startDemo();
  try {
    const root = await fetch(demo.origin);
    assert.equal(root.status,200);
    assert.match(await root.text(),/data-demo="true"/);
    const cookie = root.headers.get('set-cookie').split(';')[0];
    const base = demo.origin + '/api/jarvis/';
    const send = (route,body,extra = {}) => fetch(base + route,{method:'POST',body,
      headers:{origin:demo.origin,'content-type':'application/json','x-gt-jarvis-consent':'1',cookie,...extra}});
    assert.equal((await send('chat','{"question":"arcade"}',{cookie:''})).status,401);
    assert.equal((await send('chat','{"question":"arcade"}',{origin:'https://elsewhere.invalid'})).status,403);
    const reply = await (await send('chat','{"question":"arcade"}')).json();
    assert.match(reply.text,/Prévia simulada/);
    assert.equal(reply.action,'#gt-arcade');
    const voiceBody=JSON.stringify({replyId:reply.replyId});
    const voice=await send('voice',voiceBody);
    assert.equal(voice.headers.get('content-type'),'audio/mpeg');
    assert((await voice.arrayBuffer()).byteLength>50);
    assert.equal((await send('voice',voiceBody)).status,404);
    const fakeAudio=Buffer.from([0x1a,0x45,0xdf,0xa3,0,0,0,0]);
    const transcript=await send('transcribe',fakeAudio,{'content-type':'audio/webm'});
    assert.deepEqual(await transcript.json(),{text:'Onde fica o Arcade?'});
    assert.equal((await fetch(demo.origin + '/jarvis-server/demo.mjs')).status,404);
  } finally { await demo.close(); }
});
