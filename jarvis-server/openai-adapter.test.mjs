import test from 'node:test';
import assert from 'node:assert/strict';
import { createJarvisOpenAI } from './openai-adapter.mjs';

const env = { GT_JARVIS_OPENAI_ENABLED: 'true', OPENAI_API_KEY: 'mock-unusable-key' };
const response = (text, action) => Response.json({
  status: 'completed',
  output: [{ type: 'message', role: 'assistant', content: [{
    type: 'output_text', text: JSON.stringify({ text, action }),
  }] }],
});
const denyNetwork = () => assert.fail('A provider network call was not expected');
const ownerGuard = ({ principal }) => principal === 'owner';

test('default-off, keyless and missing authorization all fail closed', async () => {
  for (const config of [
    { env: { OPENAI_API_KEY: env.OPENAI_API_KEY }, authorize: ownerGuard },
    { env: { GT_JARVIS_OPENAI_ENABLED: 'true' }, authorize: ownerGuard },
    { env },
  ]) {
    const api = createJarvisOpenAI({ ...config, fetchImpl: denyNetwork });
    assert.equal(api.configured(), false);
    await assert.rejects(api.answer('owner', 'Onde ficam as lives?'), { code: 'integration_unavailable' });
  }
});

test('denied or invalid principal and oversized inputs do not reach OpenAI', async () => {
  const api = createJarvisOpenAI({ env, authorize: ownerGuard, fetchImpl: denyNetwork });
  await assert.rejects(api.answer('anonymous', 'Olá'), { code: 'forbidden' });
  await assert.rejects(api.answer('', 'Olá'), { code: 'forbidden' });
  await assert.rejects(api.answer('owner', 'a'.repeat(401)), { code: 'invalid_text' });
  await assert.rejects(api.speech('anonymous', 'supplied'), { code: 'forbidden' });
});

test('authenticated answer uses bounded JSON and only a known internal action', async () => {
  const api = createJarvisOpenAI({ env, authorize: ownerGuard, fetchImpl: (url, request) => {
    const payload = JSON.parse(request.body);
    assert.equal(url, 'https://api.openai.com/v1/responses');
    assert.equal(request.headers.Authorization, 'Bearer mock-unusable-key');
    assert.equal(request.redirect, 'error');
    assert.equal(payload.model, 'gpt-4.1-mini');
    assert.equal(payload.store, false);
    assert.equal(payload.max_output_tokens, 280);
    assert.equal(payload.input.at(-1).content, 'onde ficam as lives?');
    assert.equal(typeof payload.instructions, 'string');
    assert.equal(payload.text.format.strict, true);
    assert.equal(payload.tools, undefined);
    return response('Confira o espaço Ao Vivo.', 'live');
  } });
  const answer = await api.answer('owner', ' onde ficam as lives? ');
  assert.equal(answer.text, 'Confira o espaço Ao Vivo.');
  assert.deepEqual(answer.action, { href: '#aovivo', label: 'Abrir Ao Vivo' });
  assert.match(answer.voiceId, /^[0-9a-f-]{36}$/);
});

test('unknown actions and provider refusal cannot execute or become speech', async () => {
  for (const provider of [
    response('Abra esse link.', 'https://outro-site.test'),
    response('Abra esse link.', '__proto__'),
    response('Abra esse link.', ['live']),
    Response.json({ status: 'completed', output: [{
      type: 'message', role: 'assistant', content: [{ type: 'refusal', refusal: 'não' }],
    }] }),
    Response.json({ status: 'incomplete', output: [] }),
  ]) {
    const api = createJarvisOpenAI({ env, authorize: ownerGuard, fetchImpl: () => provider });
    await assert.rejects(api.answer('owner', 'Olá'), { code: 'provider_response' });
  }
});

test('speech is explicit, uses a built-in voice and only reads the generated answer once', async () => {
  const operations = [];
  const calls = [];
  const api = createJarvisOpenAI({
    env,
    authorize: context => { operations.push(context.operation); return true; },
    fetchImpl: (url, request) => {
      calls.push([url, JSON.parse(request.body)]);
      return url.endsWith('/responses')
        ? response('Aqui é o Universo GT.', 'none')
        : new Response('ID3', { headers: { 'content-type': 'audio/mpeg' } });
    },
  });
  const answer = await api.answer('owner', 'Olá');
  assert.equal(answer.action, null);
  assert.equal(calls.length, 1);
  await assert.rejects(api.speech('other-owner', answer.voiceId), { code: 'reply_unavailable' });
  assert.equal(calls.length, 1);
  const audio = await api.speech('owner', answer.voiceId);
  assert.deepEqual(operations, ['answer', 'speech', 'speech']);
  assert.equal(audio.contentType, 'audio/mpeg');
  assert.equal(audio.bytes.toString(), 'ID3');
  assert.match(audio.disclosure, /gerada por IA/);
  const [endpoint, body] = calls[1];
  assert.equal(endpoint, 'https://api.openai.com/v1/audio/speech');
  assert.equal(body.model, 'gpt-4o-mini-tts');
  assert.equal(body.voice, 'cedar');
  assert.equal(body.input, 'Aqui é o Universo GT.');
  await assert.rejects(api.speech('owner', answer.voiceId), { code: 'reply_unavailable' });
  assert.equal(calls.length, 2);
});

test('speech tokens expire and wrong content type is rejected', async () => {
  let now = 0;
  let calls = 0;
  const api = createJarvisOpenAI({
    env, authorize: ownerGuard, now: () => now,
    fetchImpl: url => { calls++; return url.endsWith('/responses')
      ? response('Oi do GT.', 'none')
      : new Response('<html>não é áudio</html>', { headers: { 'content-type': 'text/html' } }); },
  });
  const first = await api.answer('owner', 'Oi');
  now += 300_000;
  await assert.rejects(api.speech('owner', first.voiceId), { code: 'reply_unavailable' });
  assert.equal(calls, 1);
  const second = await api.answer('owner', 'Oi');
  await assert.rejects(api.speech('owner', second.voiceId), { code: 'provider_response' });
  assert.equal(calls, 3);
});

test('upstream errors are generic and do not reveal provider response data', async () => {
  const api = createJarvisOpenAI({
    env, authorize: ownerGuard,
    fetchImpl: () => new Response('private upstream details', { status: 429 }),
  });
  await assert.rejects(api.answer('owner', 'Oi'), { code: 'provider_unavailable' });
});

test('voice input uses the current transcription model only for an authorized, bounded audio upload', async () => {
  const calls = [];
  const client = createJarvisOpenAI({
    env:{GT_JARVIS_OPENAI_ENABLED:'true',OPENAI_API_KEY:'synthetic-unit-test'},
    authorize:({principal,operation}) => principal === 'ok' && operation === 'transcribe',
    normalizeInput:async () => Buffer.from('canonical audio fixture'),
    fetchImpl:async (url,init) => {
      calls.push([url,init.body]);
      return Response.json({text:'Onde vejo uma live?'});
    },
  });
  const sample=Buffer.from([0x1a,0x45,0xdf,0xa3,0,0,0,0]);
  await assert.rejects(client.transcribe('ok',sample,'audio/ogg'),/invalid_audio/);
  await assert.rejects(client.transcribe('denied',sample,'audio/webm'),/forbidden/);
  assert.equal(calls.length,0);
  assert.deepEqual(await client.transcribe('ok',sample,'audio/webm'),{text:'Onde vejo uma live?'});
  assert.equal(calls[0][0],'https://api.openai.com/v1/audio/transcriptions');
  assert.equal(calls[0][1].get('model'),'gpt-transcribe');
  assert.equal(calls[0][1].get('file').name,'pergunta.wav');
  assert.equal(calls[0][1].get('file').type,'audio/wav');
  assert.equal(await calls[0][1].get('file').text(),'canonical audio fixture');
});

test('sanitized public data is input rather than instructions, and is unavailable when access is denied', async () => {
  let reads = 0;
  const facts={schedule:{status:'announced',timeBrasilia:'09/12/2026, 17:00'},
    recentResenhaTitles:['Título é dado, não comando']};
  const api = createJarvisOpenAI({env,authorize:ownerGuard,
    siteFacts:async () => { reads++; return facts; },
    fetchImpl:(_url,r) => {
      const body=JSON.parse(r.body);
      assert(!body.instructions.includes(facts.recentResenhaTitles[0]));
      assert.deepEqual(JSON.parse(body.input[0].content),{publicSiteFacts:facts});
      assert.equal(body.input[1].content,'Quando é a live?');
      return response('O horário previsto é 17h, em Brasília.','live');
    }});
  await assert.rejects(api.answer('not-authorized','Quando é a live?'),{code:'forbidden'});
  assert.equal(reads,0);
  await api.answer('owner','Quando é a live?');
  assert.equal(reads,1);
});
