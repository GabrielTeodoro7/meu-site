(() => {
  'use strict';
  const root = document.getElementById('gt-memory');
  if (!root) return;

  const grid = root.querySelector('.memory-grid');
  const start = root.querySelector('#memory-start');
  const closePair = root.querySelector('#memory-close-pair');
  const status = root.querySelector('#memory-status');
  const attemptsOutput = root.querySelector('#memory-attempts');
  const recordOutput = root.querySelector('#memory-record');
  const pairs = [
    {mark:'▶', name:'Ao vivo'}, {mark:'✚', name:'Games'}, {mark:'✦', name:'Fé'},
    {mark:'▲', name:'Treino'}, {mark:'●', name:'Resenha'}, {mark:'◆', name:'Arcade'}
  ];
  let deck = [], open = [], attempts = 0, matched = 0, record = null;
  try {
    const saved = Number(localStorage.getItem('gt-memory-best'));
    if (Number.isInteger(saved) && saved >= pairs.length) record = saved;
  } catch {}

  function renderCounter() {
    attemptsOutput.textContent = String(attempts);
    recordOutput.textContent = record ?? '—';
  }

  function renderCard(index, state) {
    const card = deck[index];
    card.button.dataset.state = state;
    card.button.setAttribute('aria-disabled', String(state !== 'hidden'));
    card.button.textContent = state === 'hidden' ? '?' : card.mark;
    const label = state === 'hidden' ? 'fechada' : card.name + (state === 'matched' ? ', par encontrado' : '');
    card.button.setAttribute('aria-label', 'Carta ' + (index + 1) + ', ' + label);
  }

  function reveal(index) {
    const selected = deck[index];
    if (selected.button.getAttribute('aria-disabled') === 'true' || open.length === 2) return;
    open.push(index);
    renderCard(index, 'shown');
    if (open.length === 1) {
      status.textContent = selected.name + '. Escolha a segunda carta.';
      return;
    }

    attempts++;
    if (deck[open[0]].name === selected.name) {
      open.forEach(i => renderCard(i, 'matched'));
      open = [];
      matched++;
      status.textContent = 'Par encontrado: ' + selected.name + '. ' + matched + ' de ' + pairs.length + '.';
      if (matched === pairs.length) {
        const newRecord = record === null || attempts < record;
        if (newRecord) {
          record = attempts;
          try { localStorage.setItem('gt-memory-best', String(record)); } catch {}
        }
        status.textContent = 'Você encontrou todos os pares em ' + attempts + ' jogadas.' + (newRecord ? ' Novo recorde pessoal!' : '');
      }
    } else {
      status.textContent = deck[open[0]].name + ' e ' + selected.name + '. Não formam um par.';
      closePair.disabled = false;
      closePair.focus();
    }
    renderCounter();
  }

  closePair.addEventListener('click', () => {
    if (open.length !== 2) return;
    const nextFocus = deck[open[1]].button;
    open.forEach(i => renderCard(i, 'hidden'));
    open = [];
    closePair.disabled = true;
    status.textContent = 'Cartas fechadas. Tente outro par.';
    nextFocus.focus();
  });

  start.addEventListener('click', () => {
    const shuffled = [...pairs, ...pairs];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const fragment = document.createDocumentFragment();
    open = [];
    attempts = 0;
    matched = 0;
    closePair.disabled = true;
    grid.replaceChildren();
    deck = shuffled.map((card, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'memory-card';
      button.addEventListener('click', () => reveal(index));
      fragment.append(button);
      return {...card, button};
    });
    deck.forEach((_, i) => renderCard(i, 'hidden'));
    grid.append(fragment);
    start.textContent = 'Nova partida';
    status.textContent = 'Partida iniciada. Escolha duas cartas.';
    renderCounter();
    deck[0].button.focus();
  });
  renderCounter();
  start.disabled = false;
})();
