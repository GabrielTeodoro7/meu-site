const FRESH_MS = 60_000;
const RETRY_MS = 15_000;
const MAX_FUTURE_MS = 5_000;
const UNKNOWN = Object.freeze({status:'unknown',expiresAt:null});
const labels = Object.freeze({
  live:'TH ao vivo na KICK',
  offline:'TH não está ao vivo na KICK',
  unknown:'Status da KICK indisponível. Confira o canal.'
});

export function resolveBadge(data,now=Date.now()){
  if(!data || !['live','offline'].includes(data.status) ||
      typeof data.checkedAt!=='string' ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(data.checkedAt)) return UNKNOWN;
  const checked=Date.parse(data.checkedAt);
  if(!Number.isFinite(checked)||new Date(checked).toISOString()!==data.checkedAt||
      checked>now+MAX_FUTURE_MS||now-checked>=FRESH_MS) return UNKNOWN;
  return {status:data.status,expiresAt:Math.min(now,checked)+FRESH_MS};
}

// The caller must provide an approved endpoint in code, never in visitor-editable configuration.
export function mountKickStatus(badge,endpoint){
  let url;
  try{url=new URL(endpoint)}catch{return}
  if(!badge||url.protocol!=='https:'||url.username||url.password||
    url.pathname!=='/api/v1/kick/status'||url.search||url.hash||!('IntersectionObserver' in window))return;

  let pending,timer,state=null,near=false;
  function paint(next){
    if(next===state)return;
    state=next;
    badge.textContent=labels[next];
  }
  function suspend(){
    clearTimeout(timer);
    const previous=pending;
    pending=null;
    previous?.abort();
    // A page restored from cache must not display a live status from its last visit.
    if(state!==null)paint('unknown');
  }
  async function update(){
    if(!near||document.hidden||pending)return;
    // A second foreground signal should not leave a second refresh timer behind.
    clearTimeout(timer);
    const request=new AbortController();
    pending=request;
    const timeout=setTimeout(()=>request.abort(),4000);
    let result=UNKNOWN;
    try{
      const r=await fetch(url.href,{signal:request.signal,credentials:'omit',cache:'no-store',
        redirect:'error',referrerPolicy:'no-referrer'});
      if(r.ok)result=resolveBadge(await r.json());
    }catch{}
    finally{clearTimeout(timeout)}
    if(request!==pending)return;
    pending=null;
    if(!near||document.hidden)return;
    paint(result.status);
    timer=setTimeout(()=>{
      // Remove expired live/offline while the next request is still pending.
      if(result.expiresAt!==null)paint('unknown');
      update();
    },result.expiresAt===null?RETRY_MS:Math.max(0,result.expiresAt-Date.now()));
  }
  badge.setAttribute('role','status');
  badge.setAttribute('aria-atomic','true');
  const watcher=new IntersectionObserver(([entry])=>{
    const next=entry.isIntersecting;
    if(next===near)return;
    near=next;
    if(near)update();else suspend();
  },{rootMargin:'120px'});
  watcher.observe(badge);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else update();});
  window.addEventListener('pagehide',suspend);
  window.addEventListener('pageshow',e=>{if(e.persisted)update();});
}
