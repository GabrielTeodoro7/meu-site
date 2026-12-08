export default function initChat() {
  const chat = document.getElementById('gt-chat');
  const log = document.getElementById('gt-chat-log');
  const input = document.getElementById('gt-chat-q');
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
  chat.querySelector('[data-close]').onclick = () => chat.close();
  function bubble(text, question) {
    const p = document.createElement('p');
    p.className = question ? 'gt-ask' : '';
    p.textContent = (question ? 'Você: ' : 'J.A.R.V.I.S.: ') + text;
    log.append(p);
    return p;
  }
  chat.querySelector('form').onsubmit = event => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) return;
    while (log.children.length >= 11) log.firstElementChild.remove();
    bubble(question,true);
    input.value = '';
    const key = question.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const hit = intents.find(([pattern]) => pattern.test(key));
    const message = hit?.[2] === '#aovivo' && facts.agenda ? facts.agenda :
      hit?.[1] || 'Nesta prévia, consigo te ajudar com lives, clipes, Resenha, Fé Católica, Arcade, lifestyle e o Modo Pro.';
    const reply = bubble(message,false);
    if (hit) {
      const link = document.createElement('a');
      link.textContent = hit[3]; link.href = hit[2]; link.onclick = () => chat.close();
      reply.append(document.createElement('br'),link);
    }
    log.scrollTop = log.scrollHeight;
  };
  return () => { chat.showModal(); updatePanel(); sync(); };
}
