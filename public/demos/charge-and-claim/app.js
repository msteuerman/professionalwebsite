/* ==========================================================================
   app.js — Connects the rules (game.js) and the opponent (ai.js) to the
   web page. This is the only file that touches the DOM.

   Flow of one round:
     1. Human clicks Charge or an empty square  -> playHuman()
     2. The rules produce a new state, the page re-renders
     3. If the game isn't over, the computer "thinks" for a moment
        (the board is locked meanwhile), then playComputer() runs
     4. Re-render; back to step 1, or show the winner screen
   ========================================================================== */
(function () {
  'use strict';

  const G  = window.ChargeClaim;     // rules
  const AI = window.ChargeClaimAI;   // opponent

  // How long the computer pretends to think before moving (milliseconds).
  const COMPUTER_DELAY_MS = 900;

  /* ---------- Page state ---------- */
  let state = G.newGame();
  let computerThinking = false;      // true while the computer's timer runs
  let computerTimer = null;          // so Restart can cancel a pending move
  let lastMoveIndex = null;          // square to highlight
  let logEntries = [];               // newest first: { who, text, why }

  /* ---------- Elements ---------- */
  const $ = id => document.getElementById(id);
  const els = {
    board: $('board'),
    status: $('status'),
    chargeBtn: $('charge-btn'),
    chargeHint: $('charge-hint'),
    restartBtn: $('restart-btn'),
    log: $('log'),
    overlay: $('overlay'),
    overlayTitle: $('overlay-title'),
    overlayScores: $('overlay-scores'),
    overlayReason: $('overlay-reason'),
    overlayRestart: $('overlay-restart'),
    overlayClose: $('overlay-close'),
    cards: { human: $('card-human'), computer: $('card-computer') },
  };

  // Build the 16 square buttons once; later renders only update them.
  const cellButtons = [];
  for (let i = 0; i < G.CELL_COUNT; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cell';
    btn.dataset.index = String(i);
    btn.setAttribute('role', 'gridcell');
    btn.addEventListener('click', () => onCellClick(i));
    els.board.appendChild(btn);
    cellButtons.push(btn);
  }

  /* ---------- Helpers ---------- */

  function isHumanTurn() {
    return !state.over && state.current === G.HUMAN && !computerThinking;
  }

  function name(player) { return player === G.HUMAN ? 'You' : 'Computer'; }

  // Turn a move record into a readable sentence, e.g.
  // "You claimed B2 for 2 energy (1 base + 1 for a neighboring computer square)."
  function describeMove(record) {
    const who = name(record.player);
    if (record.type === 'charge') {
      return who + ' charged: energy ' + record.energyBefore + ' → ' + record.energyAfter + '.';
    }
    // Human claiming: "...next to 1 computer square". Computer: "...next to 1 of your squares".
    const n = record.opponentNeighbors;
    let breakdown = '1 base';
    if (n > 0) {
      const beside = record.player === G.HUMAN
        ? n + ' computer square' + (n === 1 ? '' : 's')
        : n + ' of your squares';
      breakdown += ' + ' + n + ' for being next to ' + beside;
    }
    return who + ' claimed ' + G.cellLabel(record.index) + ' for ' + record.cost +
      ' energy (' + breakdown + '). Energy ' + record.energyBefore + ' → ' + record.energyAfter + '.';
  }

  function addLog(record, why) {
    logEntries.unshift({ who: record.player, text: describeMove(record), why });
  }

  /* ---------- Rendering ---------- */

  function render() {
    const humanTurn = isHumanTurn();

    // Board
    for (let i = 0; i < G.CELL_COUNT; i++) {
      const btn = cellButtons[i];
      const owner = state.board[i];
      const label = G.cellLabel(i);
      btn.className = 'cell';
      btn.innerHTML = '';

      if (owner) {
        btn.classList.add(owner);
        btn.disabled = true;
        const span = document.createElement('span');
        span.className = 'owner';
        span.textContent = owner === G.HUMAN ? 'You' : 'CPU';
        btn.appendChild(span);
        btn.setAttribute('aria-label', label + ', owned by ' + name(owner));
      } else {
        const cost = G.claimCost(state, G.HUMAN, i);
        const affordable = state.energy[G.HUMAN] >= cost;
        btn.classList.add('empty', affordable ? 'affordable' : 'unaffordable');
        btn.disabled = !humanTurn || !affordable;
        const c = document.createElement('span');
        c.className = 'cost';
        c.textContent = '⚡' + cost;
        btn.appendChild(c);
        btn.setAttribute('aria-label', label + ', empty, costs ' + cost + ' energy' +
          (affordable ? '' : ' (not affordable)'));
        btn.title = label + ' — claim for ' + cost + ' energy' + (affordable ? '' : ' (you have ' + state.energy[G.HUMAN] + ')');
      }
      if (i === lastMoveIndex) btn.classList.add('last-move');
    }

    // Player cards
    for (const p of [G.HUMAN, G.COMPUTER]) {
      const breakdown = G.scoreBreakdown(state, p);
      $('energy-' + p).textContent = state.energy[p];
      $('score-' + p).textContent = breakdown.total;
      $('score-detail-' + p).textContent =
        breakdown.squares + (breakdown.squares === 1 ? ' square' : ' squares') +
        ' + ' + breakdown.pairs + (breakdown.pairs === 1 ? ' pair' : ' pairs');
      $('turns-' + p).textContent = G.turnsRemaining(state, p);
      const pips = $('pips-' + p);
      pips.innerHTML = '';
      for (let k = 0; k < G.MAX_ENERGY; k++) {
        const pip = document.createElement('i');
        if (k < state.energy[p]) pip.className = 'on';
        pips.appendChild(pip);
      }
      els.cards[p].classList.toggle('active', !state.over && state.current === p);
    }

    // Charge button
    const chargeable = humanTurn && G.canCharge(state, G.HUMAN);
    els.chargeBtn.disabled = !chargeable;
    if (state.energy[G.HUMAN] >= G.MAX_ENERGY) {
      els.chargeHint.textContent = 'Energy is full (6) — you cannot charge. Click an empty square to claim it.';
    } else {
      els.chargeHint.textContent = 'Or click an empty square to claim it. The number on each square is its cost.';
    }

    // Status line
    els.status.className = 'status';
    if (state.over) {
      const r = G.result(state);
      els.status.classList.add('over');
      els.status.textContent = 'Game over — ' +
        (r.winner === 'draw' ? 'it’s a draw.' : r.winner === G.HUMAN ? 'you win!' : 'the computer wins.');
    } else if (computerThinking) {
      els.status.classList.add('thinking');
      els.status.textContent = 'Computer is thinking…';
    } else {
      els.status.textContent = 'Your turn — charge, or claim a square.';
    }

    // Log
    els.log.innerHTML = '';
    if (logEntries.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty-log';
      li.textContent = 'No moves yet.';
      els.log.appendChild(li);
    }
    for (const entry of logEntries) {
      const li = document.createElement('li');
      li.className = entry.who;
      li.textContent = entry.text;
      if (entry.why) {
        const why = document.createElement('span');
        why.className = 'why';
        why.textContent = 'Why: ' + entry.why;
        li.appendChild(why);
      }
      els.log.appendChild(li);
    }
  }

  function showWinner() {
    const r = G.result(state);
    els.overlayTitle.className = '';
    if (r.winner === G.HUMAN) {
      els.overlayTitle.textContent = 'You win!';
      els.overlayTitle.classList.add('human');
    } else if (r.winner === G.COMPUTER) {
      els.overlayTitle.textContent = 'The computer wins.';
      els.overlayTitle.classList.add('computer');
    } else {
      els.overlayTitle.textContent = 'It’s a draw.';
    }
    els.overlayScores.textContent = 'You ' + r.scores.human + ' — Computer ' + r.scores.computer;
    els.overlayReason.textContent = r.endedBy === 'board-full'
      ? 'The board filled up after ' + state.history.length + ' moves.'
      : 'Both players used all 12 turns.';
    els.overlay.hidden = false;
    els.overlayRestart.focus();
  }

  /* ---------- Playing moves ---------- */

  function playHuman(action) {
    if (!isHumanTurn()) return;                 // ignore clicks during the computer's turn
    let next;
    try {
      next = G.applyAction(state, action, G.HUMAN);
    } catch (err) {
      // The UI disables illegal moves, so this is a safety net only.
      els.status.textContent = 'Illegal move: ' + err.message;
      return;
    }
    state = next;
    const record = state.history[state.history.length - 1];
    lastMoveIndex = record.type === 'claim' ? record.index : null;
    addLog(record, null);

    if (state.over) { render(); showWinner(); return; }

    // Hand over to the computer.
    computerThinking = true;
    render();
    computerTimer = setTimeout(playComputer, COMPUTER_DELAY_MS);
  }

  function playComputer() {
    computerTimer = null;
    const legal = G.legalActions(state, G.COMPUTER);
    const choice = AI.chooseComputerAction(state, legal);
    state = G.applyAction(state, choice.action, G.COMPUTER);
    const record = state.history[state.history.length - 1];
    lastMoveIndex = record.type === 'claim' ? record.index : null;
    addLog(record, choice.explanation);
    computerThinking = false;
    render();
    if (state.over) showWinner();
  }

  function onCellClick(index) {
    playHuman({ type: 'claim', index });
  }

  function restart() {
    if (computerTimer) { clearTimeout(computerTimer); computerTimer = null; }
    computerThinking = false;
    state = G.newGame();
    lastMoveIndex = null;
    logEntries = [];
    els.overlay.hidden = true;
    render();
    els.chargeBtn.focus();
  }

  /* ---------- Wire up buttons ---------- */

  els.chargeBtn.addEventListener('click', () => playHuman({ type: 'charge' }));
  els.restartBtn.addEventListener('click', restart);
  els.overlayRestart.addEventListener('click', restart);
  els.overlayClose.addEventListener('click', () => { els.overlay.hidden = true; els.restartBtn.focus(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.overlay.hidden) { els.overlay.hidden = true; els.restartBtn.focus(); }
  });

  // Exposed for debugging in the browser console (e.g. ChargeClaimApp.state()).
  window.ChargeClaimApp = { state: () => state, restart };

  render();
})();
