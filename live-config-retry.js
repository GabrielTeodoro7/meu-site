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
  async function retry(){
    if(pending)return;
    pending=true;
    controls.forEach(control=>control.setAttribute('aria-disabled','true'));
    status.textContent='Carregando agenda…';
    videos.textContent='Carregando vídeos…';
    try{
      await loadConfig(()=>{
        broadcast.replaceChildren();
        status.textContent='Agenda a definir';
        status.dataset.livePhase='unknown';
        date.textContent='A definir';
        countdown.textContent='A agenda será atualizada quando houver uma transmissão confirmada.';
      });
      repaint();
      if(document.activeElement===agenda){
        const target=broadcast.querySelector('a')||date;
        if(target===date)date.tabIndex=-1;
        target.focus({preventScroll:true});
      }else if(document.activeElement===videos){
        search.focus({preventScroll:true});
      }
      controls.forEach(control=>control.remove());
    }catch{
      status.textContent='Agenda indisponível';
      videos.textContent='Tentar carregar vídeos novamente';
      controls.forEach(control=>control.removeAttribute('aria-disabled'));
      pending=false;
    }
  }
  controls.forEach(control=>control.onclick=retry);
}
