import {attachMic} from './jarvis-mic.js';
export default function initChat() {
  const chat = document.getElementById('gt-chat');
  const log = document.getElementById('gt-chat-log');
  const input = document.getElementById('gt-chat-q');
  const play = chat.querySelector('[data-voice]');
  const audio = chat.querySelector('[data-audio]');
  const status = chat.querySelector('[data-status]');
  const intents = [
    [/\b(lives?|agenda|tiktok|kick|twitch|transmiss\w*|ao vivo)\b/, 'Confira a área Ao Vivo para ver os canais e saber se há um horário anunciado.', '#aovivo', 'Abrir Ao Vivo'],
    [/\b(arcade|minigames?|jogar|reflexo|memoria|recorde)\b/, 'No Arcade você pode testar seu reflexo ou jogar Memória de Sinais.', '#gt-arcade', 'Abrir o Arcade'],
    [/\b(resenha|blog|posts?|publica\w*)\b/, 'A Resenha reúne as publicações do site. Dá para ler por lá mesmo.', '#resenha', 'Abrir a Resenha'],
    [/\b(catolic\w*|igreja|fe|rezar|rosario)\b/, 'Na área de Fé Católica você encontra o espaço de oração do site.', '#fe', 'Abrir Fé Católica'],
    [/\b(pro|profiss\w*|curriculo|portfolio|projetos?|recrut\w*|empresa|contato|contratar)\b/, 'O Modo Pro tem os projetos e a trajetória profissional do Gabriel.', 'pro.html', 'Abrir o Modo Pro'],
    [/\b(lifestyle|rotina|academia|luta|vida real)\b/, 'A seção Lifestyle reúne assuntos do dia a dia fora das lives.', '#lifestyle', 'Abrir Lifestyle'],
    [/\b(clipes?|videos?|gameplay|conteudo|salvos|favoritos)\b/, 'Em Melhores momentos dá para buscar, filtrar e salvar conteúdo neste dispositivo.', '#conteudo', 'Abrir Melhores momentos'],
    [/\b(gabriel|quem|sobre)\b/, 'Este é o site do Gabriel Teodoro, com jogos, resenha, fé católica e projetos.', '#inicio', 'Voltar ao início'],
  ];
  const dashboard = chat.querySelector('#gt-brief');
  let facts = {};
  const read = file => fetch(file, {cache:'no-cache'}).then(r => {
    if (!r.ok) throw new Error();
    return r.json();
  });
  function updatePanel() {
    const list = dashboard.querySelector('ul');
    const rows = [
      ['Agenda GT', facts.agenda || 'Dados da agenda não disponíveis.', '#aovivo'],
      ['Clipes', facts.clips || 'Dados dos clipes não disponíveis.', '#conteudo'],
      ['Resenha', facts.resenha || 'Publicações não disponíveis.', '#resenha'],
      ['Modo Pro', 'Projetos e currículo.', 'pro.html'],
      ['Arcade', 'Reflexo e Memória de Sinais.', '#gt-arcade'],
    ];
    list.replaceChildren(...rows.map(([name, value, href]) => {
      const li = document.createElement('li'), link = document.createElement('a');
      link.textContent = name; link.href = href;
      link.onclick = () => chat.close();
      li.append(link, document.createTextNode(' · ' + value));
      return li;
    }));
  }
  async function sync() {
    const [c,p] = await Promise.allSettled([read('creator.json'),read('posts.json')]);
    facts = {};
    if (c.status === 'fulfilled' && c.value && typeof c.value === 'object') {
      const d = c.value;
      const raw = d.nextLive?.date;
      const at = typeof raw === 'string' && /(?:Z|[+-]\d{2}:\d{2})$/.test(raw) ? Date.parse(raw) : NaN;
      facts.agenda = at > Date.now()
        ? 'Próximo horário previsto: ' + new Intl.DateTimeFormat('pt-BR', { dateStyle:'short', timeStyle:'short', timeZone:'America/Sao_Paulo' }).format(at) + ' (Brasília).'
        : 'Sem horário futuro anunciado.';
      if (Array.isArray(d.videos)) facts.clips = d.videos.length + ' na lista de conteúdo.';
    }
    if (p.status === 'fulfilled' && Array.isArray(p.value)) {
      const title = p.value.find(item => typeof item?.title === 'string')?.title;
      facts.resenha = title ? 'No feed: ' + title : 'Nenhuma publicação no feed.';
    }
    updatePanel();
  }
  const ready = chat.dataset.connected === 'true';
  const demo = chat.dataset.demo === 'true';
  const toggle = chat.querySelector('[data-connect]');
  let connect = false;
  toggle.hidden = !ready;
  const navigation = { '#aovivo':'Abrir Ao Vivo', '#gt-arcade':'Abrir Arcade', '#conteudo':'Abrir Melhores momentos', '#resenha':'Abrir a Resenha', '#fe':'Abrir Fé Católica', '#lifestyle':'Abrir Lifestyle', 'pro.html':'Abrir Modo Pro' };
  let replyId, sound, soundUrl, active, questionEpoch = 0, voiceEpoch = 0;
  const idle = () => demo ? 'Simulação local: nenhum áudio sai deste computador; a voz é um sinal de teste.' : connect ? 'IA da OpenAI ativa · não envie dados pessoais.' : ready ? 'Se ativar, suas perguntas serão enviadas à OpenAI. A voz é gerada por IA.' : 'Prévia em texto · usa dados públicos do GT. Sem voz ou microfone. Suas perguntas ficam neste navegador.';
  function stop() {
    voiceEpoch++;
    active?.abort();
    active = null;
    if (sound) { sound.pause(); sound.removeAttribute('src'); sound.hidden = true; sound = null; }
    if (soundUrl) { URL.revokeObjectURL(soundUrl); soundUrl = null; }
    play.textContent = 'Ouvir resposta';
  }
  function request(kind, data, parse) {
    const controller = new AbortController();
    active = controller;
    const timer = setTimeout(() => controller.abort(), 12000);
    return fetch('./api/jarvis/' + kind, {
      method:'POST', headers:{'Content-Type':'application/json','X-GT-Jarvis-Consent':'1'},
      body:JSON.stringify(data), signal:controller.signal, credentials:'same-origin'
    }).then(r => { if (!r.ok) throw new Error(); return parse(r); })
      .finally(() => { clearTimeout(timer); if (active === controller) active = null; });
  }
  const micButton = chat.querySelector('[data-mic]');
  const mic = attachMic({
    button:micButton,
    send:chat.querySelector('[data-transcribe]'), discard:chat.querySelector('[data-discard]'),
    allowed:() => connect && chat.open,
    describe:text => { status.textContent = demo && text.startsWith('Enviando') ? 'Simulando a transcrição local…' : text; },
    receive:text => { input.value = text.trim().slice(0,input.maxLength); input.focus(); },
    transcribe:async (blob, signal) => {
      const r = await fetch('./api/jarvis/transcribe', {
        method:'POST', headers:{'Content-Type':blob.type,'X-GT-Jarvis-Consent':'1'},
        credentials:'same-origin', body:blob, signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])
      });
      if (!r.ok) throw new Error();
      return r.json();
    }
  });
  function setConnected(value) {
    questionEpoch++;
    stop(); replyId = null; play.hidden = true;
    connect = value && ready;
    if (!connect) mic.cancel();
    micButton.hidden = !connect || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder;
    toggle.textContent = connect ? 'Desativar IA da OpenAI' : 'Ativar IA da OpenAI';
    status.textContent = idle();
  }
  toggle.onclick = () => setConnected(!connect);
  chat.querySelector('[data-close]').onclick = () => chat.close();
  chat.addEventListener('close', () => setConnected(false));
  window.addEventListener('pagehide', () => setConnected(false));
  document.addEventListener('visibilitychange', () => { if (document.hidden) mic.cancel(); });
  play.onclick = async () => {
    if (!replyId) return;
    if (sound || active) { stop(); status.textContent = idle(); return; }
    mic.cancel();
    const expected = replyId, voice = ++voiceEpoch;
    play.textContent = 'Parar voz';
    status.textContent = 'Preparando a voz da OpenAI…';
    try {
      const blob = await request('voice',{replyId:expected},r => r.blob());
      if (!/^audio\//.test(blob.type)) throw new Error();
      if (!chat.open || expected !== replyId || voice !== voiceEpoch) return;
      soundUrl = URL.createObjectURL(blob);
      sound = audio;
      sound.src = soundUrl;
      sound.onended = () => { stop(); status.textContent = idle(); };
      status.textContent = demo ? 'Sinal sonoro de teste, não é a voz da OpenAI.' : 'Falando · voz gerada por IA';
      await sound.play();
    } catch (e) {
      if (!chat.open || voice !== voiceEpoch) return;
      if (e.name === 'NotAllowedError' && sound) {
        sound.hidden = false; status.textContent = 'Toque no player para ouvir a voz gerada por IA.'; return;
      }
      stop(); status.textContent = 'Não consegui tocar a voz da OpenAI. A resposta continua no chat.';
    }
  };
  function bubble(text, question) {
    const p = document.createElement('p');
    p.className = question ? 'gt-ask' : '';
    p.textContent = (question ? 'Você: ' : 'J.A.R.V.I.S.: ') + text;
    log.append(p);
    return p;
  }
  function showReply(text, action) {
    const reply = bubble(text, false);
    if (action) {
      const [label, href] = action;
      const link = document.createElement('a');
      link.textContent = label; link.href = href; link.onclick = () => chat.close();
      reply.append(document.createElement('br'), link);
    }
    log.scrollTop = log.scrollHeight;
  }
  chat.querySelector('form').onsubmit = async event => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) return;
    const requestId = ++questionEpoch;
    mic.cancel();
    stop(); replyId = null; play.hidden = true;
    while (log.children.length >= 11) log.firstElementChild.remove();
    bubble(question, true);
    log.scrollTop = log.scrollHeight;
    input.value = '';
    const key = question.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const hit = intents.find(([pattern]) => pattern.test(key));
    if (connect) {
      status.textContent = 'Consultando…';
      try {
        const result = await request('chat',{question},r => r.json());
        if (!chat.open || replyId || requestId !== questionEpoch) return;
        if (typeof result.text !== 'string' || !result.text.trim()) throw new Error();
        replyId = typeof result.replyId === 'string' ? result.replyId : null;
        play.hidden = !replyId;
        showReply(result.text.slice(0,1000), Object.hasOwn(navigation,result.action) ? [navigation[result.action],result.action] : null);
        status.textContent = idle();
        return;
      } catch (e) {
        if (!chat.open || requestId !== questionEpoch) return;
        status.textContent = 'Conexão com a IA indisponível; usando as informações do site.';
      }
    } else status.textContent = idle();
    let latest = hit?.[1] || 'Nesta prévia, consigo te ajudar com lives, clipes, Resenha, Fé Católica, Arcade, lifestyle e o Modo Pro.';
    if (hit?.[2] === '#aovivo' && facts.agenda) latest = facts.agenda;
    showReply(latest, hit && [hit[3],hit[2]]);
  };
  return () => {
    chat.showModal();
    status.textContent = idle();
    updatePanel(); sync();
  };
}
