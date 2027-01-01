export function mount(){
  'use strict';
  const root = document.getElementById('gt-memory');
  if (!root) return;

  const grid = root.querySelector('.memory-grid');
  const quick = root.querySelector('#memory-quick');
  const start = root.querySelector('#memory-start');
  const challenge = root.querySelector('#memory-challenge');
  const closePair = root.querySelector('#memory-close-pair');
  const status = root.querySelector('#memory-status');
  const attemptsOutput = root.querySelector('#memory-attempts');
  const pairsOutput = root.querySelector('#memory-pairs');
  const recordOutput = root.querySelector('#memory-record');
  const recordLabel = root.querySelector('#memory-record-label');
  const classicPairs = [
    {mark:'▶', name:'Ao vivo'}, {mark:'✚', name:'Games'}, {mark:'✦', name:'Fé'},
    {mark:'▲', name:'Treino'}, {mark:'●', name:'Resenha'}, {mark:'◆', name:'Arcade'}
  ];
  const modes = {
    quick: {label:'Rápido', pairs:classicPairs.slice(0,4), recordKey:'gt-memory-quick-best'},
    classic: {label:'Clássico', pairs:classicPairs, recordKey:'gt-memory-best'},
    challenge: {label:'Desafio', pairs:[...classicPairs, {mark:'◎', name:'Parcerias'}, {mark:'☰', name:'Portfólio'}], recordKey:'gt-memory-challenge-best'}
  };
  let mode = modes.classic;
  let deck = [], open = [], attempts = 0, matched = 0;
  const records = new Map();
  function readBest(option) {
    try {
      const saved = Number(localStorage.getItem(option.recordKey));
      if (Number.isSafeInteger(saved) && saved >= option.pairs.length)
        records.set(option, Math.min(saved, records.get(option) ?? Infinity));
      return true;
    } catch { return false; }
  }
  for (const option of Object.values(modes)) readBest(option);

  window.addEventListener('storage',event=>{
    const option=Object.values(modes).find(item=>item.recordKey===event.key);
    if(option&&readBest(option)&&option===mode)recordOutput.textContent=records.get(mode)??'—';
  });

  function renderCounter() {
    attemptsOutput.textContent = String(attempts);
    pairsOutput.textContent = matched + ' / ' + mode.pairs.length;
    recordLabel.textContent = 'Melhor no ' + mode.label;
    recordOutput.textContent = records.get(mode) ?? '—';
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
      status.textContent = 'Par encontrado: ' + selected.name + '. ' + matched + ' de ' + mode.pairs.length + '.';
      if (matched === mode.pairs.length) {
        // Outra aba pode ter terminado uma partida durante esta rodada.
        const canSave = readBest(mode);
        const record = records.get(mode);
        const newRecord = record === undefined || attempts < record;
        let announcement = '';
        if (newRecord) {
          records.set(mode, attempts);
          announcement = ' Melhor resultado só nesta aba. O navegador não conseguiu salvar.';
          if (canSave) {
            try {
              localStorage.setItem(mode.recordKey, String(attempts));
              announcement = ' Novo recorde pessoal!';
            } catch { /* Mantém a marca na sessão. */ }
          }
        }
        const gap = attempts - record;
        const comparison = record === undefined ? ''
          : gap === 0 ? ' Você igualou seu recorde.'
          : ' ' + Math.abs(gap) + (Math.abs(gap) === 1 ? ' jogada' : ' jogadas')
            + (gap < 0 ? ' a menos que o recorde anterior.' : ' a mais que seu recorde.');
        status.textContent = 'Você encontrou todos os pares em ' + attempts + ' jogadas.'
          + announcement + comparison;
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

  const keyboardHint = document.createElement('p');
  keyboardHint.id = 'memory-keys';
  keyboardHint.className = 'muted';
  keyboardHint.textContent = 'Use as setas para navegar e Enter ou Espaço para virar. Home e End levam à primeira e à última carta da linha.';
  grid.setAttribute('aria-describedby', keyboardHint.id);
  grid.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const key = event.key;
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return;
    const index = deck.findIndex(card => card.button === event.target);
    if (index < 0) return;
    // CSS exposes the resolved track widths, including breakpoint changes.
    const columns = getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length;
    const column = index % columns;
    const next = key === 'Home' ? index - column
      : key === 'End' ? Math.min(index - column + columns - 1, deck.length - 1)
      : key === 'ArrowUp' ? index - columns
      : key === 'ArrowDown' ? index + columns
      : key === 'ArrowLeft' && column > 0 ? index - 1
      : key === 'ArrowRight' && column + 1 < columns ? index + 1 : index;
    event.preventDefault();
    deck[next]?.button.focus();
  });

  function play(nextMode) {
    if (!keyboardHint.isConnected) grid.before(keyboardHint);
    mode = nextMode;
    const shuffled = [...mode.pairs, ...mode.pairs];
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
    status.textContent = 'Modo ' + mode.label + ': ' + mode.pairs.length + ' pares. Escolha duas cartas.';
    renderCounter();
    deck[0].button.focus();
  }
  quick.addEventListener('click', () => play(modes.quick));
  start.addEventListener('click', () => play(modes.classic));
  challenge.addEventListener('click', () => play(modes.challenge));
  renderCounter();
  quick.disabled = false;
  start.disabled = false;
  challenge.disabled = false;
}
