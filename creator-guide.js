const paths = [
  {choice:'Quero jogar', heading:'Uma pausa pra jogar', stops:[
    ['Teste seu reflexo','#gt-arcade'], ['Encontre os pares em Memória de Sinais','#gt-memory']
  ]},
  {choice:'Quero ver clipes', heading:'Clipes e canais', stops:[
    ['Ver só os vídeos','#conteudo','videos'], ['Confira a agenda e os canais','#aovivo']
  ]},
  {choice:'Quero conhecer o GT', heading:'Um pouco além da tela', stops:[
    ['Passe na Resenha','#resenha'], ['Conheça a seção Vida Real','#lifestyle']
  ]},
  {choice:'Quero explorar a fé', heading:'Fé católica no GT', stops:[
    ['Visitar a seção Fé católica','#fe'], ['Ver conteúdos de fé','#conteudo','fe']
  ]},
  {choice:'Quero propor uma collab', heading:'Bora colaborar?', directOnly:true, stops:[
    ['Veja como mandar uma proposta','#parcerias'], ['Conheça os canais do Ao Vivo','#aovivo']
  ]},
];
const visited=new Set();
const routeButtons=new Map();
let dialog, options, itinerary, close, show, destination, noClipOptions, showCategory, current;

function node(tag, label, className) {
  const el = document.createElement(tag);
  if (label) el.textContent = label;
  if (className) el.className = className;
  return el;
}

function build() {
  document.head.append(node('style','#gt-guide header{display:flex;gap:8px;align-items:center;justify-content:space-between}#gt-guide h2{margin:0}#gt-guide header button{min-width:44px;padding:7px;font-size:22px}#gt-guide .hero-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:12px 0}#gt-guide :is(a,button){min-height:44px}#gt-guide .hero-actions button{padding:6px;white-space:normal;font-size:14px}#gt-guide .hero-actions button:last-child:nth-child(odd){grid-column:1/-1}#gt-guide button[aria-pressed=true]{border-color:var(--creator-accent);box-shadow:inset 0 0 0 1px var(--creator-accent)}#gt-guide li+li{margin-top:6px}'));
  dialog = node('dialog','','gt-prefs');
  dialog.id = 'gt-guide';
  dialog.setAttribute('aria-labelledby','gt-guide-title');
  const title = node('h2','Seu rolê no GT');
  title.id = 'gt-guide-title';
  options = node('div','','hero-actions');
  itinerary = node('section');
  const header = node('header');
  close = node('button','×','btn ghost');
  close.setAttribute('aria-label','Fechar roteiro');
  header.append(title,close);
  close.type = 'button';
  close.onclick = () => dialog.close();
  show = route => {
    current=route;
    visited.add(route);
    for (const [path,button] of routeButtons) button.setAttribute('aria-pressed',String(path===route));
    const fallback = route === paths[1] && noClipOptions?.();
    const label = node('h3',fallback ? 'Ainda não há clipes por aqui' : route.heading);
    label.tabIndex = -1;
    const list = node('ol');
    const stops = fallback ? [
      fallback.profile ? ['Ver perfil no TikTok ↗',fallback.profile,true] : ['Passar na Resenha','#resenha'],
      ['Jogar no GT Arcade','#gt-arcade']
    ] : route.stops;
    for (const [text,href,action] of stops) {
      const li = node('li');
      const a = node('a',text,'btn ghost');
      a.href = href;
      if (action === true) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      } else {
        a.onclick = event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          if (action) showCategory?.(action);
          destination = href;
          dialog.close();
        };
      }
      li.append(a);
      list.append(li);
    }
    itinerary.replaceChildren(label,list);
    label.focus();
  };
  for (const route of paths) {
    const button = node('button',route.choice,'btn ghost');
    button.type = 'button';
    button.setAttribute('aria-pressed','false');
    button.onclick = () => show(route);
    routeButtons.set(route,button);
    options.append(button);
  }
  const random = node('button','Me surpreenda','btn ghost');
  random.type = 'button';
  random.onclick = () => {
    const discovery=paths.filter(path=>!path.directOnly);
    let choices=discovery.filter(path=>!visited.has(path));
    if (!choices.length) {
      visited.clear();
      visited.add(current);
      choices=discovery.filter(path=>path!==current);
    }
    show(choices[Math.floor(Math.random()*choices.length)]);
  };
  options.append(random);
  dialog.append(header,node('p','Escolha o que você tá a fim de fazer. Dois lugares pra começar.','muted'),options,itinerary);
  document.body.append(dialog);
}

export function open(trigger,clipOptions,openCategory) {
  if (!dialog) build();
  if (dialog.open) return;
  noClipOptions = clipOptions;
  showCategory = openCategory;
  for (const button of options.querySelectorAll('button[aria-pressed]')) button.setAttribute('aria-pressed','false');
  itinerary.replaceChildren();
  visited.clear();
  current=null;
  destination = '';
  dialog.onclose = () => {
    const target = destination && document.querySelector(destination);
    const heading = target && (target.querySelector('h2,h3') || target);
    if (!heading) return trigger.focus({preventScroll:true});
    if (!heading.hasAttribute('tabindex')) {
      heading.tabIndex = -1;
      heading.addEventListener('blur',() => heading.removeAttribute('tabindex'),{once:true});
    }
    heading.focus({preventScroll:true});
  };
  dialog.showModal();
}
