(() => {
  "use strict";
  const size = 3, total = size * size, full = (1 << total) - 1;
  const variants = [[4], [0, 4, 8], [0, 2, 4, 6, 8]];
  const board = document.getElementById("board");
  const outcome = document.getElementById("outcome");
  const reset = document.getElementById("reset");
  const undo = document.getElementById("undo");
  const modes = Array.from(document.querySelectorAll("#modes button"));
  const arrows = {ArrowUp:[-1,0], ArrowDown:[1,0], ArrowLeft:[0,-1], ArrowRight:[0,1]};
  const offsets = [[0,0], ...Object.values(arrows)];
  const lamps = [], history = [];
  let on = 0, layout = 0;
  const row = i => Math.floor(i / size), col = i => i % size;
  const within = (r, c) => r >= 0 && r < size && c >= 0 && c < size;
  const flip = i => offsets.reduce((mask, [dr, dc]) => {
    const r = row(i) + dr, c = col(i) + dc;
    return within(r,c) ? mask | (1 << (r * size + c)) : mask;
  }, 0);

  function display(undone = false) {
    let lit = 0;
    lamps.forEach((lamp, i) => {
      const active = Boolean(on & (1 << i));
      if (active) lit++;
      lamp.setAttribute("aria-pressed", String(active));
      lamp.setAttribute("aria-label", "Luz " + (i + 1));
      if (on === full) lamp.setAttribute("aria-disabled", "true");
      else lamp.removeAttribute("aria-disabled");
    });
    const moves = history.length;
    undo.setAttribute("aria-disabled", String(moves === 0));
    const plays = moves + (moves === 1 ? " jogada" : " jogadas");
    outcome.textContent = on === full ? "Palco aceso em " + plays + "." :
      (undone ? "Jogada desfeita. " : "") + lit + " de 9 luzes acesas. " + plays + ".";
  }

  function restart(next = layout) {
    layout = next;
    on = variants[layout].reduce((mask, i) => mask ^ flip(i), full);
    modes.forEach((mode, i) => mode.setAttribute("aria-pressed", String(i === layout)));
    history.length = 0;
    display();
  }

  for (let i = 0; i < total; i++) {
    const lamp = document.createElement("button");
    lamp.type = "button";
    lamp.className = "lamp";
    lamp.addEventListener("click", () => {
      if (on === full) return;
      on ^= flip(i);
      history.push(i);
      display();
    });
    lamp.addEventListener("keydown", event => {
      const direction = arrows[event.key];
      if (!direction) return;
      event.preventDefault();
      const r = row(i) + direction[0], c = col(i) + direction[1];
      if (within(r,c)) lamps[r * size + c].focus();
    });
    lamps.push(lamp);
    board.append(lamp);
  }
  modes.forEach((mode, i) => {
    mode.disabled = false;
    mode.addEventListener("click", () => restart(i));
  });
  undo.disabled = false;
  undo.addEventListener("click", () => {
    if (!history.length) return;
    on ^= flip(history.pop());
    display(true);
  });
  reset.disabled = false;
  reset.addEventListener("click", () => restart());
  restart();
})();
