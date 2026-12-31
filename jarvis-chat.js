// Validar o dia civil antes de aplicar o fuso: Date normaliza 31/04 para 01/05.
// Mesma regra em creator.js e jarvis-chat.js, que podem carregar separadamente.
function agendaTimestamp(raw){
  if(typeof raw!=="string"||raw.startsWith("0000-")||
    !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?(?:[Zz]|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(raw))return NaN;
  const day=raw.slice(0,10),civil=new Date(day+"T00:00:00Z");
  if(!Number.isFinite(+civil)||civil.toISOString().slice(0,10)!==day)return NaN;
  return Date.parse(raw.toUpperCase());
}
export default function initChat() {
  const chat = document.getElementById('gt-chat');
  const log = document.getElementById('gt-chat-log');
  const input = document.getElementById('gt-chat-q');
  // A short viewport can leave the focused question clipped inside the dialog.
  // Scroll only the dialog, preserving the page position and the typed draft.
  window.addEventListener('resize', () => {
    if (!chat.open || document.activeElement !== input) return;
    const field = input.getBoundingClientRect(), box = chat.getBoundingClientRect();
    if (field.bottom > box.bottom - 4) chat.scrollTop += field.bottom - box.bottom + 4;
    else if (field.top < box.top + 4) chat.scrollTop += field.top - box.top - 4;
  });
  const latestIntent = /\b(ultim\w*|recent\w*|novo|nova)\b/;
  function knownDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
    const date = new Date(value);
    return Number.isFinite(+date) && date.toISOString().slice(0,10) === value ? value : '';
  }
  function newest(items, dateOf) {
    let best, bestDate = '';
    for (const item of items) {
      const date = knownDate(dateOf(item));
      if (date > bestDate) { best = item; bestDate = date; }
    }
    return best;
  }
  const memoryIntent = /\b(memoria|modo desafio|modo classico|modo rapido|(?:4|6|8|quatro|seis|oito) pares)\b/;
  const memoryFollowUp = /^(?:e )?(?:(?:o|no|do) )?(?:desafio|classico|rapido|qual a diferenca)[?!. ]*$/;

  const stageHref = 'assets/arcade/palco/';
  const stageRules = 'No Acende o Palco, você precisa acender as nove luzes. Cada toque muda a luz escolhida e as vizinhas de cima, de baixo e dos lados. Tem três desafios fixos e um desafio do dia, sem cronômetro.';
  const stageRecord = /^(?:e )?(?:tem |meu |qual o )?recordes?[?!. ]*$/;
  const recordIntent = /\b(recordes?|melhor marca|melhor tempo)\b/;
  function arcadeRecords(key) {
    const games = [
      ['Reflexo','gt-reaction-best',1,'ms'],
      ['Memória Clássico','gt-memory-best',6,'jogadas'],
      ['Memória Desafio','gt-memory-challenge-best',8,'jogadas'],
      ['Memória Rápido','gt-memory-quick-best',4,'jogadas'],
    ];
    const chosen = [[1,/\bclassico\b/],[2,/\bdesafio\b/],[3,/\brapido\b/]]
      .filter(([,intent]) => intent.test(key)).map(([i]) => i);
    const specific = /\b(reflexo|melhor tempo)\b/.test(key) ? [0]
      : chosen.length ? chosen : /\bmemoria\b/.test(key) ? [1,2,3] : [0,1,2,3];
    try {
      const scores = specific.map(i => {
        const [label,storageKey,min,unit] = games[i];
        const value = Number(localStorage.getItem(storageKey));
        return [label,Number.isSafeInteger(value) && value >= min ? value + ' ' + unit : null];
      });
      if (!scores.some(([,value]) => value)) return 'Ainda não tem recorde de ' +
        scores.map(([label]) => label).join(' ou ') + ' neste navegador. Complete uma rodada para marcar o primeiro.';
      return 'Seus recordes neste navegador: ' +
        scores.map(([label,value]) => label + ': ' + (value ?? 'sem recorde')).join('; ') + '.';
    } catch {
      return 'Não consegui acessar seus recordes neste navegador.';
    }
  }
  const gameHref = 'pro.html#projeto-deu-bicho';
  const gameIntent = /\b(deu[ -]*bicho|happy[ -]*mart|guaxin(?:im|ins)|gateon games)\b/;
  const gameStatus = /\b(baix\w*|download|lanc\w*|disponivel|jogar|data|quando|sai|sair)\b/;
  const gameTeam = /\b(jogadores?|equipe|cooperativo|coop|multiplayer|bots?|sozinho|quantas pessoas|quantos podem jogar|quantos itens)\b/;
  const gameFollowUp = /^(?:e )?(?:(?:ja )?(?:da (?:pra|para)|posso) (?:baixar|jogar)|quantos (?:jogadores|podem jogar|itens)|quantas pessoas|quando (?:vai )?(?:lanca|lancar|sai|sair|estreia)|(?:qual (?:a |o )?)?(?:data de lancamento|lancamento)|como funciona)[?!. ]*$/;
  const gameIntro = 'DEU BICHO! é um jogo de terror cooperativo em desenvolvimento pela GATEON Games, com C++ e Unreal Engine 5.5. No HappyMart, a equipe de guaxinins coleta os itens da missão e procura a saída.';
  const intents = [
    [/\b(animac\w*|movimento|efeitos visuais|preferencias|personalizar|cor de destaque)\b/, 'Em Personalizar experiência você pode desligar as animações e escolher a cor do site. A escolha fica só neste dispositivo.', '#gt-customize', 'Abrir preferências'],
    [/\b(parcer\w*|collabs?|patrocin\w*|publi)\b/, 'Em Parcerias e collabs você encontra o contato para propor uma ação, live ou projeto com o Universo GT.', '#parcerias', 'Ver Parcerias'],
    [gameIntent, gameIntro, gameHref, 'Ver DEU BICHO! no Modo Pro'],
    [/\bpede\s?on\b/, 'O PedeON by GATEON é um projeto de pedidos para restaurantes. Tem um protótipo demonstrativo e um painel conectado ao Supabase para cardápio e pedidos. Está em desenvolvimento, sem lançamento comercial.', 'pro.html#projeto-pedeon', 'Ver PedeON no Modo Pro'],
    [/\b(gateon|gation)\b/, 'GATEON é a marca empresarial em construção do Gabriel Teodoro. Entre seus projetos estão o PedeON, voltado a pedidos de restaurantes, e a GATEON Games, responsável pelo jogo DEU BICHO! Não é um anúncio de lançamento comercial.', 'pro.html#projetos', 'Ver projetos da GATEON'],
    [/\b(launch\s?control)\b/, 'O LaunchControl organiza pedidos de manutenção e orçamentos entre clientes, oficinas e fornecedores. O back-end usa Java e Spring Boot.', 'pro.html#projeto-launchcontrol', 'Ver LaunchControl no Modo Pro'],
    [/\b(aprimore)\b/, 'O Aprimore 6.0 reúne atividades, rotina escolar e recursos de acessibilidade. A plataforma usa React 19, TypeScript, TanStack Start e Supabase.', 'pro.html#projeto-aprimore', 'Ver Aprimore no Modo Pro'],
    [/\b(acend[ea]r? o palco|jogo do palco|quebra-cabeca do palco)\b|^palco[?!. ]*$/, stageRules, stageHref, 'Jogar Acende o Palco'],
    [/\b(microfone|lives?|agenda|tiktok|kick|twitch|transmiss\w*|ao vivo)\b/, 'Confira a área Ao Vivo para ver os canais e saber se há um horário anunciado.', '#aovivo', 'Abrir Ao Vivo'],
    [/\b(controle|arcade|minigames?|jogar|reflexo|memoria|recordes?|melhor marca|melhor tempo|modo desafio|modo classico|modo rapido|(?:4|6|8|quatro|seis|oito) pares)\b/, 'No Arcade tem Reflexo, Memória de Sinais e Acende o Palco.', '#gt-arcade', 'Abrir o Arcade'],
    [/\b(resenha|blog|posts?|publica\w*)\b/, 'A Resenha reúne as publicações do site. Dá para ler por lá mesmo.', '#resenha', 'Abrir a Resenha'],
    [/\b(crucifixo|catolic\w*|igreja|fe|rezar|rosario)\b/, 'Na área de Fé Católica você encontra o espaço de oração do site.', '#fe', 'Abrir Fé Católica'],
    [/\b(pro|profiss\w*|curriculo|portfolio|projetos?|recrut\w*|empresa|contato|contratar)\b/, 'O Modo Pro tem os projetos e a trajetória profissional do Gabriel.', 'pro.html', 'Abrir o Modo Pro'],
    [/\b(luvas?|muay thai|jiu[ -]?jitsu|tatame)\b/, 'As luvas são do Muay Thai. O TH também treina jiu-jítsu. Quer conhecer um pouco do lado dele fora das lives?', '#muay-thai', 'Ver os treinos'],
    [/\bletreiro\b/, 'O letreiro leva às redes oficiais do TH.', '#redes', 'Ver as redes'],
    [/\bfones?\b/, 'O TH coloca o fone a caminho do setup. A seção Ao Vivo tem a agenda e os canais oficiais.', '#aovivo', 'Abrir Ao Vivo'],
    [/\b(vinheta|abertura)\b/, 'O quarto do TH é a abertura do site. Dá para começar a explorar sem esperar um vídeo.', '#inicio', 'Abrir o quarto'],
    [/\b(quarto|estudio|objetos?|setup)\b/, 'No quarto do TH, toca na cadeira do setup pra ir às lives, no monitor pra ver vídeos ou no boneco pra conhecer o TH. Dá pra usar Tab e Enter também.', '#inicio', 'Explorar o quarto'],
    [/\b(lifestyle|rotina|academia|luta|vida real)\b/, 'Em Além da tela tem treino, futebol e a resenha com os amigos.', '#lifestyle', 'Ver Além da tela'],
    [/\b(monitor|clipes?|videos?|gameplay|conteudo|salvos|favoritos)\b/, 'Em Melhores momentos dá para buscar, filtrar e salvar conteúdo neste dispositivo.', '#conteudo', 'Abrir Melhores momentos'],
    [/\b(casaco|historia|trajetoria|th|gabriel|quem|sobre)\b/, 'TH é o Gabriel Teodoro. Ele reúne os amigos pra jogar e fazer live. Fora da câmera, treina, vive a fé católica e estuda Engenharia de Software.', '#historia', 'Conhecer o TH'],
  ];
  const networks = {kick:["KICK","https://kick.com/souoth"],youtube:["YouTube","https://www.youtube.com/@ugabrielteodoro"],instagram:["Instagram","https://www.instagram.com/ugabrielteodoro"],tiktok:["TikTok","https://www.tiktok.com/@ugabrielteodoro"]};
  const dashboard = chat.querySelector('#gt-brief');
  let facts = {}, agendaTimer;
  function agendaText(){
    const at=facts.at;
    if(at===undefined)return '';
    if(!(at>Date.now()))return 'Sem horário futuro anunciado.';
    const fmt=timeZone=>new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone}).format(at);
    const br=fmt('America/Sao_Paulo'),local=fmt();
    return 'Próximo horário previsto: '+br+' (Brasília).'+(local===br?'':' Seu horário: '+local+'.');
  }
  function refreshAgenda(){
    clearTimeout(agendaTimer);
    if(!chat.open)return;
    updatePanel();
    const wait=facts.at-Date.now();
    if(wait>0)agendaTimer=setTimeout(refreshAgenda,Math.min(wait,2147483647));
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAgenda()});
  window.addEventListener('pageshow',refreshAgenda);
  let topic = '';
  let refresh;
  const panelValues = [];
  const videoIntent = /\b(clipes?|videos?|gameplay)\b/;
  const savedIntent = /\b(salvos|favoritos)\b/;
  const firstChoices = ['Ver clipes', 'Quero jogar', 'Tem live?'];
  const followUp = /^(?:(?:e )?(?:onde|como|qual|quais|quantos|tem mais)|me explica|me conta mais|sim|pode ser)(?:[?!. ]*)$/;
  const partnerWhere = /\b(onde|contato|canal|perfil|enviar|mandar)\b/;
  const partnerWhat = /\b(o que|quais dados|quais informacoes|como preparar)\b/;
  const partnerFollowUp = /^(?:e )?(?:onde (?:eu )?(?:mando|envio)|qual (?:o )?(?:contato|perfil|canal)|o que (?:eu )?(?:mando|envio)|como preparar(?: a proposta)?)[?!. ]*$/;
  const threads = {
    [gameHref]: {
      ask:gameIntro,
      options:['Quantos jogadores?', 'Já dá para baixar?'],
      detail(key) {
        if (gameTeam.test(key)) return 'O Modo Pro demonstra a regra de meta e ameaça para um a quatro jogadores, numa partida sem bots. Isso não confirma que o multiplayer ou o jogo completo estejam publicados.';
        if (gameStatus.test(key)) return 'O projeto está em desenvolvimento. Ainda não tenho uma data de lançamento nem uma versão pública confirmada para baixar. Confira o estudo no Modo Pro.';
        return gameIntro;
      },
    },
    '#parcerias': {
      ask:'Quer achar o canal oficial ou saber o que mandar na proposta?',
      options:['Onde mando?', 'O que mando?'],
      detail(key) {
        if (partnerWhat.test(key)) return 'Na primeira mensagem, coloque seu nome e o perfil da marca ou canal, a ideia da collab e o papel de cada lado. Se já tiver, inclua uma previsão de data.';
        return 'Use o canal oficial em Parcerias e collabs. A proposta é enviada por lá, não pelo chat nem por formulário deste site.';
      },
    },
    '#aovivo': {
      ask:'Você quer ver os canais ou saber quando é a próxima live?',
      options:['Quais canais?', 'Quando é a próxima live?'],
      detail(key) {
        if (/\b(canais|onde|como)\b/.test(key)) {
          return facts.channels?.length ? 'Canais com link no Universo GT: ' + facts.channels.join(', ') + '. Os links ficam em Ao Vivo.' :
            'Não consegui confirmar os canais agora. Confira os links publicados na área Ao Vivo.';
        }
        return agendaText() || 'Não consegui confirmar um horário agora. Dá pra conferir a agenda em Ao Vivo.';
      },
    },
    '#conteudo': {
      ask:'Você quer achar clipes ou rever algo que salvou?',
      options:['Tem clipes?', 'Como acho meus salvos?'],
      detail(key) {
        if (savedIntent.test(key)) return 'Posso abrir a sua lista de salvos em Melhores momentos. Os favoritos ficam só neste dispositivo.';
        return facts.clipCount === 0 ? 'Ainda não há vídeos na lista do site. Abra Vídeos para conferir os canais disponíveis, ou jogue uma partida no Arcade.' :
          Number.isInteger(facts.clipCount) ? facts.clips + ' Posso abrir a lista de vídeos pra você.' :
          'Ainda não consegui confirmar a lista. Você pode abrir a área de vídeos mesmo assim.';
      },
    },
    '#gt-arcade': {
      ask:'Você prefere testar seu reflexo, encontrar pares ou acender as luzes do palco?',
      options:['Como jogo Reflexo?', 'Como jogo Memória de Sinais?', 'Como jogo Acende o Palco?', 'Meus recordes'],
      detail(key, memory) {
        if (recordIntent.test(key)) return arcadeRecords(key);
        if (memory) return 'Vire duas cartas e encontre os pares. O Rápido tem 4 pares, o Clássico tem 6 pares e o Desafio tem 8. Cada modo tem recorde próprio neste dispositivo, sem cronômetro.';
        if (/\breflexo\b/.test(key)) return 'Comece a rodada e espere aparecer AGORA! Toque ou pressione Enter. Se tocar antes do sinal, a rodada não conta.';
        return 'Pra uma partida rápida, tenta Reflexo. Pra encontrar pares, tem Memória de Sinais. Se prefere um quebra-cabeça de lógica, joga Acende o Palco.';
      },
    },
  };
  async function read(file, signal) {
    try {
      const response = await fetch(file, {cache:'no-cache', signal});
      if (response.ok) return await response.json();
    } catch { /* Keep unrelated panel rows usable. */ }
  }
  function followLink(event) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const href = event.currentTarget.getAttribute('href');
    chat.close();
    const filter = event.currentTarget.dataset.jarvisFilter;
    if (filter === 'salvos' || filter === 'videos') {
      const search = document.getElementById('creator-search');
      if (search) search.value = '';
      document.querySelector('#creator-filters [data-filter="' + filter + '"]')?.click();
    }
    if (!href?.startsWith('#')) return;
    const section = document.getElementById(href.slice(1));
    const heading = section?.matches('h1,h2,h3') ? section : section?.querySelector('h1,h2,h3');
    if (!heading) return;
    // Let the browser update the fragment/history before placing focus at the destination.
    setTimeout(() => {
      if (chat.open || location.hash !== href) return;
      section.scrollIntoView({behavior:'instant'});
      if (!heading.hasAttribute('tabindex')) {
        heading.tabIndex = -1;
        heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), {once:true});
      }
      heading.focus({preventScroll:true});
    }, 0);
  }
  function mountPanel() {
    const rows = [
      ['Agenda GT', '#aovivo'],
      ['Clipes', '#conteudo', 'videos'],
      ['Resenha', '#resenha'],
      ['Modo Pro', 'pro.html'],
      ['Arcade', '#gt-arcade'],
    ];
    dashboard.querySelector('ul').replaceChildren(...rows.map(([name, href, filter], i) => {
      const li = document.createElement('li'), link = document.createElement('a');
      link.textContent = name; link.href = href;
      if (filter) link.dataset.jarvisFilter = filter;
      link.onclick = followLink;
      panelValues[i] = document.createTextNode('');
      li.append(link, panelValues[i]);
      return li;
    }));
  }
  function updatePanel() {
    [
      agendaText() || 'Dados da agenda não disponíveis.',
      facts.clips || 'Dados dos clipes não disponíveis.',
      facts.resenha || 'Publicações não disponíveis.',
      'Projetos e currículo.',
      'Reflexo, Memória de Sinais e Acende o Palco.',
    ].forEach((value, i) => {
      const text = ' · ' + value;
      if (panelValues[i].data !== text) panelValues[i].data = text;
    });
  }
  const platformHosts = {
    kick:['kick.com'], youtube:['youtube.com','youtu.be'], instagram:['instagram.com'],
    tiktok:['tiktok.com'], twitch:['twitch.tv']
  };
  function platformUrl(value, hosts) {
    if (typeof value !== 'string') return null;
    try {
      const u = new URL(value);
      return u.protocol === 'https:' && !u.username && !u.password && !u.port &&
        hosts.some(host => u.hostname === host || u.hostname.endsWith('.' + host)) ? u.href : null;
    } catch { return null; }
  }
  function videoUrl(item) {
    return typeof item?.title === 'string' ? platformUrl(item.url,Object.values(platformHosts).flat()) : null;
  }
  async function sync() {
    refresh?.abort();
    const controller = new AbortController();
    refresh = controller;
    const current = () => chat.open && refresh === controller && !controller.signal.aborted;
    const deadline = setTimeout(() => controller.abort(), 10000);
    let videos, posts;
    function repaint() {
      if (Array.isArray(videos) && Array.isArray(posts)) {
        facts.clipCount = new Set([...videos,...posts].map(videoUrl).filter(Boolean)).size;
        facts.clips = facts.clipCount === 0 ? 'Nenhum vídeo listado.' :
          facts.clipCount + (facts.clipCount === 1 ? ' vídeo na lista.' : ' vídeos na lista.');
      }
      updatePanel();
    }
    try {
      await Promise.all([
        read('creator.json', controller.signal).then(d => {
          if (!current() || !d || typeof d !== 'object' || Array.isArray(d)) return;
          videos = d.videos;
          const raw = d.nextLive?.date;
          const at = agendaTimestamp(raw);
          facts.at=at;
          refreshAgenda();
          facts.channels = Object.entries({tiktok:'TikTok',kick:'Kick',youtube:'YouTube',twitch:'Twitch'})
            .filter(([key]) => platformUrl(d.channels?.[key],platformHosts[key]))
            .map(([, label]) => label);
          repaint();
        }),
        read('posts.json', controller.signal).then(data => {
          if (!current() || !Array.isArray(data)) return;
          posts = data;
          const entries = posts.filter(item => typeof item?.title === 'string' && item.title.trim());
          const title = (newest(entries, item => item.date) || entries[0])?.title;
          facts.resenha = title ? 'No feed: ' + title : 'Nenhuma publicação no feed.';
          repaint();
        }),
      ]);
    } finally {
      clearTimeout(deadline);
      if (refresh === controller) refresh = null;
    }
  }
  chat.querySelector('[data-close]').onclick = () => chat.close();
  function bubble(text, question) {
    const p = document.createElement('p');
    p.className = question ? 'gt-ask' : '';
    p.textContent = (question ? 'Você: ' : 'J.A.R.V.I.S.: ') + text;
    log.append(p);
    return p;
  }
  const form = chat.querySelector('form');
  let stopVoice;
  function choices(host, labels) {
    if (!labels?.length) return;
    const group = document.createElement('span');
    group.className = 'gt-chat-choices';
    labels.forEach(label => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = () => { ask(label); input.focus(); };
      group.append(button);
    });
    host.append(group);
  }
  function latestPost() {
    const posts = [...document.querySelectorAll('#creator-posts .post')]
      .filter(post => post.querySelector('h3[id^="resenha-"]')?.textContent.trim());
    return newest(posts, post => post.querySelector('time')?.dateTime)
      ?.querySelector('h3[id^="resenha-"]');
  }
  function ask(question) {
    if (!chat.open || !question) return;
    stopVoice?.();
    // Only the most recent recognized public topic is kept, and only until close.
    log.querySelector('.gt-chat-choices')?.remove();
    while (log.children.length >= 11) log.firstElementChild.remove();
    bubble(question,true);
    const key = question.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    // A pergunta sobre o objeto do estúdio continua levando a Ao Vivo.
    const asksForVoice = /\b(voz|ditar|ditado|ouvir resposta)\b/.test(key) ||
      (/\bmicrofone\b/.test(key) && /\b(ativ\w*|lig\w*|permit\w*|configur\w*|acesso|permissao|meu microfone)\b/.test(key)
        && !/\bmicrofone (?:do|de) (?:quarto|estudio|th|gabriel)\b/.test(key));
    if (asksForVoice) {
      const hasControls = chat.querySelector('.voice-trigger:not(:disabled), .voice-tools');
      bubble(hasControls
        ? 'As opções de voz estão aqui no painel. Leitura e ditado dependem dos recursos locais em português do seu navegador. O microfone só liga quando você escolhe ditar. Isso não é a voz do ChatGPT.'
        : 'A voz não está disponível neste navegador. Você pode continuar digitando por aqui. Quando disponível, a leitura é local, não é a voz do ChatGPT.',false);
      topic='';
      log.scrollTop=log.scrollHeight;
      return;
    }
    const network = key.match(/\b(kick|youtube|instagram|tiktok)\b/)?.[1];
    if (network && !/\b(quando|horas|horario|hoje|amanha|agenda)\b/.test(key)) {
      const [name,href]=networks[network];
      const reply=bubble(network==="kick" ? "O canal do TH é souoth. O status da transmissão aparece na própria KICK." : "Este é o perfil oficial do TH no "+name+".",false);
      const link=document.createElement("a");
      link.textContent="Abrir "+name; link.href=href; link.target="_blank"; link.rel="noopener noreferrer";
      reply.append(document.createElement("br"),link);
      topic=network==="kick"?"#aovivo":"";
      log.scrollTop=log.scrollHeight;
      return;
    }
    const current = intents.find(row => row[2] === topic);
    const sameTopic = followUp.test(key) ||
      (topic === '#aovivo' && /\b(quais canais|quando|que horas|horario|onde assisto)\b/.test(key)) ||
      (topic === '#conteudo' && /\b(salvos|favoritos|quantos clipes)\b/.test(key)) ||
      (topic === '#gt-arcade' && memoryFollowUp.test(key)) ||
      (topic === '#parcerias' && partnerFollowUp.test(key)) ||
      (topic === '#resenha' && latestIntent.test(key)) ||
      (topic === gameHref && gameFollowUp.test(key));
    const topicShortcut = (topic === '#parcerias' && partnerFollowUp.test(key)) ||
      (topic === stageHref && stageRecord.test(key)) || (topic === gameHref && gameFollowUp.test(key));
    // Uma live sobre o jogo continua sendo uma pergunta da agenda, não do lançamento.
    const gameLive = gameIntent.test(key) && /\b(lives?|ao vivo|transmiss\w*|agenda)\b/.test(key) &&
      !/\b(lanc\w*|baix\w*|download|parcer\w*|collabs?|patrocin\w*)\b/.test(key);
    const hit = (gameLive ? intents.find(row => row[2] === '#aovivo') : null) ||
      (topicShortcut ? current : null) || intents.find(([pattern]) => pattern.test(key)) || (sameTopic ? current : null);
    const href = hit?.[2];
    const thread = threads[href];
    const memory = href === '#gt-arcade' && (memoryIntent.test(key) || (recordIntent.test(key) && /\b(classico|desafio|rapido)\b/.test(key)) || (topic === href && memoryFollowUp.test(key)));
    const requestedDetail = href === gameHref ? gameStatus.test(key) || gameTeam.test(key) :
      href === '#aovivo' ? /\b(tem|esta|ta|rolando|agora|agenda|quando|horas|horario|canais|onde|quais)\b/.test(key) :
      href === '#conteudo' ? videoIntent.test(key) || savedIntent.test(key) || /\b(tem|quantos)\b/.test(key) :
      href === '#parcerias' ? partnerWhere.test(key) || partnerWhat.test(key) || partnerFollowUp.test(key) :
      href === '#gt-arcade' && (memory || recordIntent.test(key) || /\breflexo\b/.test(key));
    const latest = href === '#resenha' && latestIntent.test(key);
    const latestHeading = latest ? latestPost() : null;
    let msg, suggestions;
    if (thread) {
      msg = requestedDetail || (sameTopic && href === topic) ? thread.detail(key,memory) : thread.ask;
      suggestions = requestedDetail ? null : thread.options;
    } else if (href === stageHref && recordIntent.test(key)) {
      msg = 'Acende o Palco conta as jogadas da rodada, mas não guarda recordes.';
    } else if (hit) {
      msg = latestHeading ? 'A publicação mais recente na Resenha é “' + latestHeading.textContent + '”.' :
        latest ? 'Ainda não consegui confirmar qual é a publicação mais recente. Confira na Resenha.' : hit[1];
      if (href === '#resenha' && !latest) suggestions = ['Qual a última publicação?'];
      if (href === 'pro.html') suggestions = ['PedeON', 'Aprimore', 'LaunchControl', 'DEU BICHO!'];
      if (href === 'pro.html#projetos') suggestions = ['PedeON', 'DEU BICHO!'];
    } else {
      msg = /^(oi|ola|e ai|salve|fala)[?!. ]*$/.test(key) ?
        'Salve! O que você tá a fim de fazer por aqui?' :
        'Essa eu ainda não consigo responder. Quer ver clipes, jogar ou dar uma olhada na agenda?';
      suggestions = firstChoices;
    }
    const reply = bubble(msg,false);
    if (href === '#gt-customize') {
      const group = document.createElement('span');
      group.className = 'gt-chat-choices';
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = hit[3];
      button.onclick = () => {
        const launch = document.getElementById('gt-customize');
        chat.close();
        launch.focus({preventScroll:true});
        launch.click();
        document.getElementById('gt-motion-pref').focus({preventScroll:true});
      };
      group.append(button);
      reply.append(group);
    } else if (hit) {
      const link = document.createElement('a');
      const saved = href === '#conteudo' && savedIntent.test(key);
      const clips = href === '#conteudo' && !saved && (requestedDetail || (sameTopic && href === topic));
      if (saved || clips) link.dataset.jarvisFilter = saved ? 'salvos' : 'videos';
      link.textContent = latestHeading ? 'Ler a publicação' : saved ? 'Abrir meus salvos' : memory ? 'Abrir Memória de Sinais' : clips ? 'Abrir Vídeos' : hit[3];
      link.href = latestHeading ? '#' + latestHeading.id : memory ? '#gt-memory' : href;
      link.onclick = followLink;
      reply.append(document.createElement('br'),link);
      if (clips && facts.clipCount === 0) {
        const arcade = document.createElement('a');
        arcade.textContent = 'Jogar no Arcade';
        arcade.href = '#gt-arcade';
        arcade.onclick = followLink;
        reply.append(document.createElement('br'),arcade);
      }
    }
    topic = href || '';
    choices(reply, suggestions);
    log.scrollTop = log.scrollHeight;
  }
  form.onsubmit = event => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) return;
    ask(question);
    input.value = '';
  };
  function reset() {
    // Do not keep replies, typed drafts or topics between openings.
    topic = '';
    input.value = '';
    log.replaceChildren();
  }
  mountPanel();
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const supportsLocalDictation = typeof Recognition?.available === 'function' && 'processLocally' in Recognition.prototype;
  if ('speechSynthesis' in window || supportsLocalDictation) {
    const voice=document.createElement('button');
    voice.type='button';
    voice.className='btn ghost voice-trigger';
    voice.textContent='Opções de voz';
    let pending=false, attempt=0;
    voice.onclick=async()=>{
      if(pending)return;
      pending=true;
      voice.setAttribute('aria-disabled','true');
      try{
        // Só a tentativa vigente pode instalar os controles, mesmo se o módulo anterior chegar depois.
        let timer;
        const module=await Promise.race([
          import('./assets/serra/voice.js?v=11'+(attempt?'&retry='+attempt:'')),
          new Promise((_,reject)=>{timer=setTimeout(reject,8000)})
        ]).finally(()=>clearTimeout(timer));
        stopVoice=await module.attachVoice(chat,form,input,log);
        const restore=chat.open&&document.activeElement===voice;
        voice.remove();
        if(restore)(chat.querySelector('.voice-tools button:not([hidden])')||input).focus();
      }catch{
        attempt++;
        voice.textContent='Tentar carregar opções de voz novamente';
      }finally{
        pending=false;
        voice.removeAttribute('aria-disabled');
      }
    };
    chat.querySelector("footer").append(voice);
  }
  chat.addEventListener('close', () => {
    if (chat.open) return;
    clearTimeout(agendaTimer);
    refresh?.abort();
    reset();
  });
  return () => {
    if (chat.open) return;
    reset();
    clearTimeout(agendaTimer);
    facts = {};
    choices(bubble('Salve! O que você tá a fim de fazer por aqui?',false),firstChoices);
    chat.showModal();
    const portrait = chat.querySelector('[data-hologram]');
    if (!portrait.hasAttribute('src')) portrait.src = 'assets/gt-jarvis-hologram.svg?v=3';
    updatePanel();
    sync();
  };
}
