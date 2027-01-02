export function setup(loadConfig,repaint){
  const broadcast=document.getElementById('live-links');
  const status=document.getElementById('live-status');
  const date=document.getElementById('next-live');
  const countdown=document.getElementById('live-countdown');
  const results=document.getElementById('creator-results');
  const search=document.getElementById('creator-search');
  function button(label,after){
    const control=document.createElement('button');
    control.className='btn ghost';
    control.type='button';
    control.textContent=label;
    after.after(control);
    return control;
  }
  const agenda=button('Tentar carregar agenda e canais novamente',broadcast);
  const videos=button('Tentar carregar vídeos novamente',results);
  const controls=[agenda,videos];
  let pending=false;
  async function retry(automatic=false){
    if(pending)return;
    pending=true;
    // O salto nativo pode terminar antes ou depois da resposta.
    let protectedLink=null;
    if(!automatic&&document.activeElement===agenda&&location.hash==='#aovivo'){
      const guard=new AbortController(),stop=()=>guard.abort();
      const options={signal:guard.signal,passive:true};
      for(const type of ['keydown','pointerdown','touchstart','wheel','hashchange','pagehide','blur'])
        window.addEventListener(type,stop,options);
      document.addEventListener('focusin',event=>{
        const owner=protectedLink||agenda;
        if(event.target===owner)return;
        if(event.relatedTarget!==owner||event.target.id!=='aovivo'||location.hash!=='#aovivo')return stop();
        owner.focus({preventScroll:true});
      },options);
      setTimeout(stop,1500);
    }
    const startY=window.scrollY;
    let movedAway=false;
    controls.forEach(control=>control.setAttribute('aria-disabled','true'));
    status.textContent='Carregando agenda…';
    videos.textContent='Carregando vídeos…';
    try{
      await loadConfig(()=>{
        // A resposta não deve levar de volta quem rolou para outra seção.
        const current=document.activeElement;
        if(controls.includes(current)&&(automatic||Math.abs(window.scrollY-startY)>1)){
          const rect=current.getBoundingClientRect();
          movedAway=rect.bottom<=0||rect.top>=window.innerHeight;
        }
        status.textContent='Agenda a definir';
        status.dataset.livePhase='unknown';
        date.textContent='A definir';
        countdown.textContent='A agenda será atualizada quando houver uma transmissão confirmada.';
      });
      repaint();
      const active=document.activeElement;
      const target=active===agenda?(broadcast.querySelector('a')||date):active===videos?search:null;
      if(!movedAway&&broadcast.contains(target))protectedLink=target;
      controls.forEach(control=>control.remove());
      if(target){
        if(target===date)date.tabIndex=-1;
        target.focus({preventScroll:true});
        if(movedAway)return;
        const bounds=target.getBoundingClientRect();
        // The sticky header can cover a focused link even when it is in the viewport.
        const top=document.querySelector('.creator-header')?.getBoundingClientRect().bottom||0;
        if(bounds.top<top||bounds.bottom>document.documentElement.clientHeight){
          target.scrollIntoView({block:'center',behavior:'instant'});
        }
      }
    }catch{
      status.textContent='Agenda indisponível';
      videos.textContent='Tentar carregar vídeos novamente';
      controls.forEach(control=>control.removeAttribute('aria-disabled'));
      pending=false;
    }
  }
  controls.forEach(control=>control.onclick=()=>retry());
  return ()=>{if(agenda.isConnected)retry(true)};
}
