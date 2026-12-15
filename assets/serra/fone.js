// Seis folhas independentes, sempre com o mesmo ângulo para a mesma rolagem.
export function mount(booth,enabled,schedule) {
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('2d');
  if(!context) throw new Error('Canvas indisponível');
  canvas.width=canvas.height=448;
  booth.append(canvas);
  const cue=booth.querySelector('.cue');
  const sheets=new Map();
  let drawn=-1;
  function load(key) {
    if(key<0 || key>=6 || sheets.has(key) || !enabled()) return;
    const image=new Image();
    image.decoding='async';
    sheets.set(key,null);
    image.src=new URL('fones-'+key+'.webp', import.meta.url).href;
    image.decode().then(()=>{
      if(image.naturalWidth!==1792 || image.naturalHeight!==896) throw new Error('Quadro incompleto');
      sheets.set(key,image);
      schedule();
    }).catch(()=>{
      // A foto da cabine e o caminho até a live permanecem visíveis.
      booth.parentElement.classList.add('still');
    });
  }
  const ease=x=>x*x*(3-2*x);
  const ramp=(x,a,b)=>ease(Math.min(1,Math.max(0,(x-a)/(b-a))));
  return function show(p){
    if(!enabled()) return;
    const t=ramp(p,0,.86);
    const index=Math.round(47*t);
    const key=Math.floor(index/8);
    if(p<.95) {
      load(key);
      if(sheets.get(key)){
        load(key+1);
        if(index%8<3) load(key-1);
      }
    }
    const image=sheets.get(key);
    if(image && drawn!==index){
      context.clearRect(0,0,448,448);
      context.drawImage(image,(index%4)*448,(index%8>=4?1:0)*448,448,448,0,0,448,448);
      drawn=index;
      canvas.dataset.angle=String(index);
      booth.classList.add('lit');
    }
    if(drawn<0)return;
    // A luz da janela reaparece quando a concha sai de quadro.
    const exit=ramp(p,.70,.96);
    const middle=Math.sin(Math.PI*t);
    canvas.style.transform='translate3d('+(-7*middle+18*exit)+'%, '+(4-8*middle-9*exit)+'%,0) scale('+(1+.16*middle+.7*exit)+')';
    canvas.style.opacity=1-exit;
    booth.style.setProperty('--room',String(ramp(p,.56,.98)));
    cue.style.opacity=1-ramp(p,.32,.52)+ramp(p,.78,.98);
    cue.style.transform='translateY('+(p<.56?-18*ramp(p,.3,.55):20*(1-ramp(p,.68,.98)))+'%)';
    if(cue.dataset.last!==String(p>.55)){
      cue.dataset.last=String(p>.55);
      cue.firstChild.data=p>.55?'Bora pra':'Coloca';
      cue.lastElementChild.textContent=p>.55?'live.':'fone.';
      cue.querySelector('br').nextSibling.data=p>.55?'':'o ';
    }
  };
}
