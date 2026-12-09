// Local-only UI rehearsal. Never calls OpenAI and never reads API credentials.
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { createJarvisOpenAI } from './openai-adapter.mjs';
import { createJarvisHandler } from './http-gateway.mjs';

const ROOT = new URL('../',import.meta.url);
const STATIC = new Set([
  'index.html','pro.html','creator.json','posts.json','favicon.svg','styles.css','responsive.css',
  'creator.css','creator-map.css','arcade-memory.css','jarvis-signal.css','theme.js','creator.js',
  'cinematic.css','cinematic.js','arcade.js','arcade-memory.js','jarvis-launch.js','jarvis-chat.js',
  'jarvis-server/client/connected.js','jarvis-server/client/mic.js',
  'assets/gt-jarvis-hologram.svg','app.js','motion.css','motion.js','hub.js','search.js',
  'cinematic-intro.js','creator-guide.js',
]);
const TYPES = {html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',svg:'image/svg+xml'};
const TONE = 'SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYxLjcuMTAzAAAAAAAAAAAAAAD/83DAAAAAAAAAAAAASW5mbwAAAA8AAAAJAAADdwBLS0tLS0tLS0tLS2FhYWFhYWFhYWFheHh4eHh4eHh4eHiPj4+Pj4+Pj4+Pj6WlpaWlpaWlpaWlvLy8vLy8vLy8vLzS0tLS0tLS0tLS0unp6enp6enp6enp//////////////8AAAAATGF2YzYxLjE5AAAAAAAAAAAAAAAAJAQ4AAAAAAAAA3ea0zlYAAAAAAAAAAAAAAAAAP/zMMQADdBilF9PCAAAp9t+AH79+/fv37+7x4rFYrHlT/HrBUBIBcDoZHgIBkHwfD/BDg+/hiUd38p5/o9/oyAP8CO71YI4S7v//QTMB//zMsQJEMjajAmboADq/KwsEmYDbCjDKxKgzcoA5xkLYhq0DejRORqByxxNqIcOcOd+Yk6TJl/l4mjEul36gaEoS/g0JToNKv///6CR3J7/8zDEBxAweigB30gARcFgBYYACjAAwD8wHIAjC4GaYKAOPGmPDUJh44RYYUKBRGAsgEhgGAC6YCIAQg4AZCoAMJAAV+wqZr0Wa6nKMgD/8zLEBxAAfiAAB7IwBAAaSgPEAIINCKMDQXsxe7lD+RqHMI4bszHxCjDcBtMGUDI8lzXGBRqST5SSM2sf9FX/3f2/T/Xo///9St9JW7iA//MwxAkM2HooANf6gHMMGMyXNkwPDfMDOA1jCoRPs1HEVCOfgfMpjeAIojgPFQB07mMvRE5+i7W/Ov0wJO0kAGGQFxEBkKg3gETAwypQ//MwxBYNkHYoAAewMM5yIfCqKUZNgWJhSghGCMA2f0AapepesH0MqDf////7FT8AbbtvsAB0K03QL5fL+ggRQEdPppvoYAAAIHki4uL2//MyxCAWKZrBv1FAA4Ln2iJ/y73BCSKChlSWLugdi7wiJTiibu//CJTi7wHYfn2goKGFg0MqOH8D8DP/N8BkAMjj4Y/AQhQQm1bYhALhSf/zMMQJECFelAGSkABYBsAWdIxwAYDQhQJiyuLNIgS+vkCKZOF3/JopuamX/mR88YqTS//zE4wMkgN/xICzQWIgFn/5ekxBTUUzLjEwMP/zMMQJAAADSAHAAACqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqg==';

export async function startDemo({ port = 0 } = {}) {
  const cookie = 'gt_demo=' + randomUUID();
  let handler, origin, calls = 0;
  const adapter = createJarvisOpenAI({
    env:{GT_JARVIS_OPENAI_ENABLED:'true',OPENAI_API_KEY:'fixture-only'},
    authorize:({principal}) => principal === 'demo-session' && ++calls <= 90,
    normalizeInput:async () => Buffer.from('fixture, no provider'),
    fetchImpl:async (url, options) => {
      if (url.endsWith('/responses')) {
        const {input} = JSON.parse(options.body);
        const action = /arcade|jogar/i.test(input.at(-1)?.content || '') ? 'arcade' : 'live';
        const text = action === 'arcade' ? 'Prévia simulada: posso abrir o Arcade do Universo GT.' : 'Prévia simulada: abra Ao Vivo para consultar a agenda do Universo GT.';
        return Response.json({status:'completed',output:[{type:'message',role:'assistant',content:[{type:'output_text',text:JSON.stringify({text,action})}]}]});
      }
      if (url.endsWith('/audio/speech')) return new Response(Buffer.from(TONE,'base64'),{headers:{'Content-Type':'audio/mpeg'}});
      if (url.endsWith('/audio/transcriptions')) return Response.json({text:'Onde fica o Arcade?'});
      return new Response(null,{status:404});
    },
  });
  const server = http.createServer(async (input,output) => {
    try {
      if (!['127.0.0.1','::1'].includes(input.socket.remoteAddress) || input.headers.host !== new URL(origin).host) {
        output.writeHead(403).end(); return;
      }
      const url = new URL(input.url,origin);
      if (url.origin !== origin) { output.writeHead(403).end(); return; }
      if (url.pathname.startsWith('/api/jarvis/')) {
        const request = new Request(url,{method:input.method,headers:input.headers,
          ...(input.method === 'POST' ? {body:Readable.toWeb(input),duplex:'half'} : {})});
        const response = await handler(request);
        output.writeHead(response.status,Object.fromEntries(response.headers));
        output.end(Buffer.from(await response.arrayBuffer())); return;
      }
      if (input.method !== 'GET') { output.writeHead(405).end(); return; }
      const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      if (!STATIC.has(file)) { output.writeHead(404).end(); return; }
      const type = TYPES[file.split('.').at(-1)];
      let body = await readFile(new URL(file,ROOT));
      const headers = {'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
      if (file === 'index.html') {
        headers['Set-Cookie'] = cookie + '; HttpOnly; SameSite=Strict; Path=/';
        body = body.toString('utf8').replace('<dialog id="gt-chat"','<dialog data-connected="true" data-demo="true" id="gt-chat"');
      }
      output.writeHead(200,headers).end(body);
    } catch {
      if (!output.headersSent) output.writeHead(500);
      output.end();
    }
  });
  await new Promise((resolve,reject) => { server.on('error',reject); server.listen(port,'localhost',resolve); });
  origin = 'http://localhost:' + server.address().port;
  handler = createJarvisHandler({origin,adapter,identify:request =>
    request.headers.get('cookie')?.split(';').some(value => value.trim() === cookie) ? 'demo-session' : null});
  return {origin,close:() => new Promise((resolve,reject) => server.close(err => err ? reject(err) : resolve()))};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const demo = await startDemo({port:4310});
  process.stdout.write('J.A.R.V.I.S. — preview local sem OpenAI: ' + demo.origin + '\n');
}
