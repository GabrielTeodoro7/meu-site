const { Miniflare, convertV4MiniflareOptions } = require('miniflare');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const dir = __dirname;
const modules = ['cloudflare.mjs','worker.mjs','status.mjs'].map(path => ({
  type:'ESModule', path:dir+'/'+path, contents:fs.readFileSync(dir+'/'+path,'utf8')
}));
const config = { modulesRoot:dir, modules, compatibilityDate:'2026-12-17', compatibilityFlags:['fetch_redirect_error'],
  durableObjects:{KICK_STATUS:{className:'KickStatusObject',useSQLite:true}} };
const url = 'http://localhost/api/v1/kick/status';
const init = { headers:{ Origin:'https://gabrielteodoro7.github.io' } };
const fixture = (bindings,handler) => {
  const opts = convertV4MiniflareOptions({...config,bindings});
  opts.workers[0].dev.outboundService = {type:'fetcher',handler};
  return new Miniflare(opts);
};
(async () => {
  const seen = [];
  function upstream(request) {
    seen.push(request.url);
    if (request.url === 'https://id.kick.com/oauth/token' && request.method === 'POST')
      return Response.json({access_token:'fixture',token_type:'Bearer'});
    if (request.url === 'https://api.kick.com/public/v1/channels?slug=souoth' && request.headers.get('Authorization') === 'Bearer fixture')
      return Response.json({data:[{slug:'souoth',stream:{is_live:true},other:'not public'}]});
    return new Response(null,{status:500});
  }
  const empty = fixture({},upstream);
  try {
    const unknown = await empty.dispatchFetch(url,init);
    assert.equal(unknown.status,503);
    assert.deepEqual(await unknown.json(),{status:'unknown',checkedAt:null});
    assert.equal(unknown.headers.get('access-control-allow-origin'),init.headers.Origin);
    assert.equal(seen.length,0);
    console.log('workerd/SQLite: no credentials -> 503 unknown');
  } finally { await empty.dispose(); }
  const mf = fixture({KICK_CLIENT_ID:'test',KICK_CLIENT_SECRET:'test'},upstream);
  try {
    const responses = await Promise.all(Array.from({length:8},()=>mf.dispatchFetch(url,init)));
    if (responses[0].status !== 200) console.error(seen, await responses[0].clone().text());
    for (const rsp of responses) {
      assert.equal(rsp.status,200);
      const json = await rsp.json();
      assert.equal(json.status,'live');
      assert.ok(Number.isFinite(Date.parse(json.checkedAt)));
      assert.deepEqual(Object.keys(json).sort(),['checkedAt','status']);
    }
    assert.deepEqual(seen,['https://id.kick.com/oauth/token','https://api.kick.com/public/v1/channels?slug=souoth']);
    console.log('workerd/SQLite: 8 concurrent GETs -> 200, one mocked upstream lookup');
  } finally { await mf.dispose(); }
  const redirected = [];
  const requestRedirect = fixture({KICK_CLIENT_ID:'test',KICK_CLIENT_SECRET:'test'},request => {
    redirected.push(request.url);
    return new Response(null,{ status:302, headers:{ Location:'https://blocked.example/' } });
  });
  try {
    const rsp = await requestRedirect.dispatchFetch(url,init);
    assert.equal(rsp.status,503);
    assert.deepEqual(await rsp.json(),{status:'unknown',checkedAt:null});
    assert.deepEqual(redirected,['https://id.kick.com/oauth/token']);
    console.log('workerd/SQLite: upstream redirect -> 503, never followed');
  } finally { await requestRedirect.dispose(); }
})().catch(e => { console.error(e); process.exitCode=1; });
