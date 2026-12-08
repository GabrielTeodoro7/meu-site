// Mount only behind the site's authenticated, quota-controlled HTTPS backend.
const headers = { 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' };
const json = (status, body) => Response.json(body,{ status, headers });
const fail = (status) => json(status,{ error:'jarvis_unavailable' });
const allowed = new Set(['#aovivo','#conteudo','#resenha','#fe','#lifestyle','#gt-arcade','pro.html']);

async function readBody(req, max) {
  const stream = req.body?.getReader();
  if (!stream) throw new Error();
  let count = 0;
  const parts = [];
  try {
    for (;;) {
      const { done,value } = await stream.read();
      if (done) break;
      count += value.byteLength;
      if (count > max) { await stream.cancel(); throw new Error(); }
      parts.push(value);
    }
  } finally { stream.releaseLock(); }
  return Buffer.concat(parts);
}

async function readObject(req) {
  const obj = JSON.parse((await readBody(req,2048)).toString('utf8'));
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error();
  return obj;
}

export function createJarvisHandler({ origin, identify, adapter, basePath = '/api/jarvis' } = {}) {
  const trusted = new URL(origin);
  if (trusted.origin !== origin || (trusted.protocol !== 'https:' && trusted.hostname !== 'localhost') ||
      typeof identify !== 'function' || typeof adapter?.configured !== 'function') {
    throw new Error('Invalid private J.A.R.V.I.S. configuration');
  }
  return async function handle(req) {
    const url = new URL(req.url);
    const { pathname } = url;
    const isChat = pathname === basePath + '/chat';
    const isVoice = pathname === basePath + '/voice';
    const isTranscribe = pathname === basePath + '/transcribe';
    if (url.origin !== origin || (!isChat && !isVoice && !isTranscribe)) return fail(404);
    if (req.method !== 'POST') return fail(405);
    if (req.headers.get('origin') !== origin || req.headers.get('x-gt-jarvis-consent') !== '1') return fail(403);
    const type = req.headers.get('content-type')?.split(';')[0].trim();
    if (isTranscribe ? !['audio/webm','audio/mp4','audio/ogg'].includes(type) : type !== 'application/json') return fail(415);
    if (!adapter.configured()) return fail(503);
    let principal;
    try { principal = await identify(req); } catch { return fail(401); }
    if (typeof principal !== 'string' || !principal) return fail(401);
    let payload;
    try { payload = isTranscribe ? await readBody(req,256 * 1024) : await readObject(req); } catch { return fail(400); }
    try {
      if (isTranscribe) return json(200,await adapter.transcribe(principal,payload,type));
      if (isChat) {
        if (typeof payload.question !== 'string' || !payload.question.trim() || payload.question.length > 160) return fail(400);
        const result = await adapter.answer(principal,payload.question);
        return json(200,{ text:result.text, action:allowed.has(result.action?.href) ? result.action.href : null, replyId:result.voiceId });
      }
      if (typeof payload.replyId !== 'string' || !/^[0-9a-f-]{36}$/i.test(payload.replyId)) return fail(400);
      const audio = await adapter.speech(principal,payload.replyId);
      return new Response(audio.bytes,{ headers:{...headers,'Content-Type':'audio/mpeg'} });
    } catch (err) {
      return fail(err?.code === 'forbidden' ? 403 : err?.code === 'reply_unavailable' ? 404 : err?.code === 'invalid_audio' ? 400 : 503);
    }
  };
}
