'use strict';
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const animate = (el, frames, duration) => {
  if (!reduced.matches && el.animate) el.animate(frames,{duration,easing:'cubic-bezier(.21,.66,.23,1)'});
};
const scenes = [
  ['Universo','Gabriel Teodoro','TH','Games, lives e resenha com os amigos.','Bem-vindo ao meu universo.','Explorar universo','#creator'],
  ['Na live','Creator','01','O jogo é só o começo.','A resenha acontece no áudio.','Ver canais','#creator'],
  ['GATEON','Profissional','02','Do primeiro esboço ao código.','Conheça meus projetos.','Ver projetos','#pro']
];
let current = 0;
const shots = all('.shots img');
async function change(step) {
  current = (current+step+3)%3;
  const n = current, img = shots[n];
  if (!img.src) img.src = img.dataset.src;
  try { await img.decode(); } catch { current=shots.findIndex(i=>!i.hidden);return; }
  if (n!==current) return;
  for (const shot of shots) shot.hidden = shot !== img;
  const [title,category,num,a,b,cta,url]=scenes[n];
  $('#title').textContent=title;
  $('h1 img').hidden=n!==0;
  $('#label').replaceChildren(category,Object.assign(document.createElement('b'),{textContent:'/'}),num);
  $('#intro').replaceChildren(a,document.createElement('br'),b);
  $('#go').firstChild.data=cta+' ';
  $('#go').href=url;
  $('.slider strong').textContent='0'+(n+1);
  $('em').style.width=(n+1)*100/3+'%';
  animate(img,[{opacity:.25,transform:'scale(1.04)'},{opacity:1,transform:'none'}],850);
  animate($('#caption'),[{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],520);
}
$('#prev').onclick=()=>change(-1);
$('#next').onclick=()=>change(1);
animate(shots[0],[{transform:'scale(1.045)'},{transform:'none'}],1800);
animate($('h1'),[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(-20%)'}],820);
const menu = open => {
  $('#menu').classList.toggle('open',open);
  $('#toggle').setAttribute('aria-expanded',open);
};
$('#toggle').onclick=()=>menu(!$('#menu').classList.contains('open'));
document.addEventListener('click',e=>{
  if(!e.target.closest('#toggle')) menu(false);
  if(!e.target.closest('#assistant,#guide') && !$('#assistant').hidden) guide(false);
});
function highlight(){
  $('header').classList.toggle('solid',scrollY>34);
  const section=all('main section').filter(el=>el.getBoundingClientRect().top<=innerHeight*.38).pop();
  for(const a of all('nav a')) {
    if(a.hash==='#'+section?.id) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
addEventListener('scroll',highlight,{passive:true});
highlight();
const reveal = new IntersectionObserver(entries=>{
  for(const entry of entries) if(entry.isIntersecting){
    animate(entry.target,[{opacity:.35,transform:'translateY(22px)'},{opacity:1,transform:'none'}],650);
    reveal.unobserve(entry.target);
  }
},{threshold:.1});
all('.chapter>div').forEach(e=>reveal.observe(e));
const official=location.pathname.includes('/assets/horizonte/');
async function blog(){
  const data=await fetch(official?'../../posts.json':'resenha.json');
  const articles=(await data.json()).slice(0,6).map(post=>{
    const article=document.createElement('article');
    for(const [tag,key] of [['small','date'],['h3','title'],['p','text']]){
      const node=document.createElement(tag);
      node.textContent=post[key];
      article.append(node);
    }
    return article;
  });
  if(articles.length) $('#posts').replaceChildren(...articles);
}
blog().catch(()=>{}); // mantém o link para o blog se a rede falhar
$('#share').onclick=async()=>{
  const url=official?location.href.split('#')[0]:'https://gabrielteodoro7.github.io/meu-site/';
  try {
    if(navigator.share) await navigator.share({title:document.title,url});
    else {await navigator.clipboard.writeText(url);$('#status').textContent='Link copiado.';}
  } catch(error){if(error.name!=='AbortError') $('#status').textContent=url;}
};

// Guia sem transmissão de texto a servidores de IA.
let listening;
function guide(show){
  $('#assistant').hidden=!show;
  $('#guide').setAttribute('aria-expanded',show);
  if(show){
    $('#assistant .close').focus({preventScroll:true});
    animate($('aside img'),[{opacity:.2,transform:'perspective(400px) rotateY(-16deg)'},{opacity:1,transform:'none'}],580);
  }else{
    listening?.abort();
    window.speechSynthesis?.cancel();
  }
}
$('#guide').onclick=()=>guide($('#assistant').hidden);
$('#assistant .close').onclick=()=>{guide(false);$('#guide').focus()};
$('#move').onclick=()=>document.body.classList.toggle('left');
$('#jump').onclick=()=>guide(false);
addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!$('#assistant').hidden) $('#assistant .close').click();
    else if($('#menu').classList.contains('open')){menu(false);$('#toggle').focus();}
  }
});
const topics=[
  [/pedeon|restaurante/,'O PedeON é o projeto da GATEON para pedidos e gestão de restaurantes.','pro'],
  [/launch|oficina/,'O LaunchControl aproxima clientes e oficinas. Veja o repositório na área profissional.','pro'],
  [/deu bicho/,'Deu Bicho! é o projeto de jogo do Gabriel. O código fica no GitHub.','pro'],
  [/profissi|trabalho|projeto|gateon|software|codigo|aprimor|seguranca/,'Gabriel estuda Engenharia de Software e desenvolve aplicações full stack. Conheça PedeON, Aprimore e LaunchControl.','pro'],
  [/parceria|contato|contrat|empresa/,'Para falar com o TH sobre uma parceria, mande uma mensagem no Instagram.','contato'],
  [/blog|resenha|texto/,'O TH escreve sobre a rotina e os projetos na Resenha.','resenha'],
  [/live|video|canal|jogo|game|clipe/,'Tem lives na KICK e vídeos no TikTok. O horário da próxima transmissão ainda não está confirmado aqui.','creator'],
  [/treino|academia|\bfe\b|catolic/,'O TH é católico e treina jiu-jítsu e Muay Thai. Saiba mais em Fora da live.','creator'],
  [/gabriel|\bth\b|quem|trajetoria/,'TH é Gabriel Teodoro, criador de conteúdo e estudante de Engenharia de Software.','creator']
];
function answer(input){
  const key=input.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const [,text,id]=topics.find(([pattern])=>pattern.test(key))||[null,'Não encontrei esse assunto. Tente “lives”, “projetos”, “fé” ou “contato”.','inicio'];
  $('#reply').textContent=text;
  $('#jump').href='#'+id;
  $('#jump').textContent=({inicio:'Início',pro:'Projetos',creator:'Creator',resenha:'Resenha',contato:'Contato'})[id]+' →';
  animate($('aside img'),[{transform:'rotate(0)'},{transform:'rotate(-3deg)'},{transform:'none'}],640);
}
$('form').onsubmit=e=>{e.preventDefault();answer($('input').value);$('input').value=''};
if(window.speechSynthesis){
  $('#voice').hidden=false;
  $('#voice').onclick=()=>{
    speechSynthesis.cancel();
    const msg=new SpeechSynthesisUtterance($('#reply').textContent);
    msg.lang='pt-BR';
    msg.onerror=()=>$('#notice').textContent='Voz indisponível neste dispositivo.';
    speechSynthesis.speak(msg);
  };
}
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
if(Recognition && isSecureContext){
  $('#mic').hidden=false;
  $('#mic').onclick=()=>{
    if(listening){listening.abort();return;}
    if(!confirm('O navegador pode enviar áudio ao serviço de reconhecimento de voz. Ativar o microfone agora?'))return;
    try{
      listening=new Recognition();
      listening.lang='pt-BR';
      listening.onresult=e=>answer(e.results[0][0].transcript);
      listening.onerror=()=>$('#notice').textContent='Não captei sua voz. Tente escrever.';
      listening.onend=()=>{listening=null;$('#mic').textContent='Falar'};
      listening.start();$('#mic').textContent='Parar';$('#notice').textContent='';
    }catch{listening=null;$('#notice').textContent='Microfone indisponível.'}
  };
}

// Travelling por uma malha de montanhas. Projeção em perspectiva e névoa por distância.
const film=$('dialog'), canvas=$('canvas'), ctx=canvas.getContext('2d');
let frame;
function render(t){
  const w=canvas.width,h=canvas.height;
  const sky=ctx.createLinearGradient(0,0,0,h*.64);
  sky.addColorStop(0,'#03101e');sky.addColorStop(.48,'#24526a');sky.addColorStop(.86,'#ff8751');sky.addColorStop(1,'#ffc991');
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#fff3c2';ctx.beginPath();ctx.arc(w/2,h*.55,h*.055,0,Math.PI*2);ctx.fill();
  const camera=14*(1-Math.cos(Math.PI*t));
  for(let i=104;i>=2;i--){
    const z=i+Math.floor(camera),d=z-camera,scale=h/d;
    ctx.fillStyle='hsl(204 52% '+(4+d*.27)+'%)';
    ctx.beginPath();ctx.moveTo(0,h);
    for(let j=-70;j<=70;j++){
      const x=j*1.7;
      const elevation=(Math.abs(x)*.49)*(1+.23*Math.sin(z*.36+x*.18)+.12*Math.cos(x*.72-z*.28)+.06*Math.sin(x*2+z));
      ctx.lineTo(w*.5+(x+1.6*Math.sin(t*5))*scale,h*.52+(5+t*3-elevation)*scale);
    }
    ctx.lineTo(w,h);ctx.fill();
  }
}
$('#watch').onclick=()=>{
  film.showModal();
  canvas.width=Math.min(innerWidth,1400);canvas.height=Math.round(canvas.width*innerHeight/innerWidth);
  const start=performance.now();
  let last=-50;
  function tick(time){
    if(!film.open)return;
    const ms=reduced.matches?8200:Math.min(time-start,8200);
    if(ms-last>=33||ms===8200){
      last=ms;
      if(ctx)render(ms/8200);
      $('#line').textContent=ms<2500?'Entre amigos.':ms<5100?'Dentro e fora do jogo.':'Universo GT';
    }
    if(ms<8200)frame=requestAnimationFrame(tick);
  }
  tick(start);
};
film.onclose=()=>cancelAnimationFrame(frame);
$('dialog .close').onclick=()=>film.close();
$('#exit').onclick=()=>{film.close();location.hash='creator'};
