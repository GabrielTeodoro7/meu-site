(() => {
  const bot = document.getElementById('gt-bot');
  const chat = document.getElementById('gt-chat');
  if (!chat?.showModal) return;
  const log = document.getElementById('gt-chat-log');
  const input = document.getElementById('gt-chat-q');
  const play = chat.querySelector('[data-voice]');
  const status = chat.querySelector('[data-status]');
  const speech = window.speechSynthesis;
  const voices = () => speech?.getVoices().filter(v => v.localService && /^pt(-|$)/i.test(v.lang)) || [];
  let latest = log.textContent.trim(), utterance;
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
  function stop() {
    if (!utterance) return;
    utterance = null;
    play.textContent = 'Ouvir resposta';
    speech.cancel();
  }
  bot.hidden = false;
  bot.onclick = () => {
    if (chat.open) return;
    play.hidden = !speech || !window.SpeechSynthesisUtterance;
    chat.showModal();
  };
  chat.querySelector('[data-close]').onclick = () => chat.close();
  chat.addEventListener('close', () => { stop(); status.textContent = ''; });
  play.onclick = () => {
    if (utterance) { stop(); return; }
    const available = voices();
    const voice = available.find(v => /^pt-br$/i.test(v.lang)) || available[0];
    if (!voice) { status.textContent = 'Sem voz local em português neste aparelho. A resposta está no chat.'; return; }
    status.textContent = '';
    const line = new SpeechSynthesisUtterance(latest);
    line.voice = voice; line.lang = voice.lang; line.rate = 0.94;
    const finish = () => {
      if (utterance !== line) return;
      utterance = null; play.textContent = 'Ouvir resposta';
    };
    line.onend = finish;
    line.onerror = () => {
      if (utterance === line) status.textContent = 'Não consegui falar. Você pode ler a resposta no chat.';
      finish();
    };
    utterance = line; play.textContent = 'Parar voz';
    try { speech.speak(line); } catch { line.onerror(); }
  };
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
    stop();
    status.textContent = '';
    const key = question.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const hit = intents.find(([pattern]) => pattern.test(key));
    latest = hit?.[1] || 'Ainda não sei responder isso. Posso ajudar com lives, conteúdo, Resenha, Fé Católica, Arcade, lifestyle ou portfólio.';
    while (log.children.length >= 11) log.firstElementChild.remove();
    bubble(question, true);
    const reply = bubble(latest, false);
    if (hit) {
      const link = document.createElement('a');
      link.textContent = hit[3]; link.href = hit[2];
      link.onclick = () => chat.close();
      reply.append(document.createElement('br'), link);
    }
    log.scrollTop = log.scrollHeight;
    input.value = '';
  };
})();
