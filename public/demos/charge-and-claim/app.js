/* ==========================================================================
   app.js — Connects the rules (game.js) and the opponent (ai.js) to the
   web page. This is the only file that touches the DOM.

   Flow of one round:
     1. Human clicks Charge or an empty square  -> playHuman()
     2. The rules produce a new state, the page re-renders
     3. If the game isn't over, the computer "thinks" for a moment
        (the board is locked meanwhile), then playComputer() runs
     4. Re-render; back to step 1, or show the winner screen

   Claim previews (cost and points gained) are worked out here by asking the
   rules engine, never by re-implementing a rule: the cost comes from
   G.claimCost / G.legalActions, and the points come from scoring the state
   G.applyAction would produce (G.scoreBreakdown before vs after).
   ========================================================================== */
(function () {
  'use strict';

  const G  = window.ChargeClaim;     // rules
  const AI = window.ChargeClaimAI;   // opponent
  const F  = window.ChargeClaimFormat; // shared wording ("1 point" vs "2 points")

  // How long the computer pretends to think before moving (milliseconds).
  const COMPUTER_DELAY_MS = 900;

  /* ---------- Page state ---------- */
  let state = G.newGame();
  let computerThinking = false;      // true while the computer's timer runs
  let computerTimer = null;          // so Restart can cancel a pending move
  let lastMoveIndex = null;          // square to highlight
  let logEntries = [];               // newest first: { who, text, why }
  let notice = null;                 // one-off message for the status line (e.g. why a claim failed)
  let focusIndex = 0;                // roving tab stop on the board
  let hoverIndex = null;             // square under the pointer, for the preview
  let lastHumanGain = 0;             // points your last move added (status line only)

  /* ---------- Elements ---------- */
  const $ = id => document.getElementById(id);
  const els = {
    board: $('board'),
    status: $('status'),
    statusPill: $('status-pill'),
    statusTitle: $('status-title'),
    statusDetail: $('status-detail'),
    chargeBtn: $('charge-btn'),
    chargeHint: $('charge-hint'),
    restartBtn: $('restart-btn'),
    preview: $('preview'),
    previewTitle: $('preview-title'),
    previewBody: $('preview-body'),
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
  // Squares that can't be claimed use aria-disabled (not the disabled
  // attribute) so they stay focusable and hoverable and can explain why.
  const cellButtons = [];
  for (let i = 0; i < G.CELL_COUNT; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cell';
    btn.dataset.index = String(i);
    btn.tabIndex = i === focusIndex ? 0 : -1;
    btn.style.setProperty('--r', G.rowOf(i));
    btn.style.setProperty('--c', G.colOf(i));
    btn.addEventListener('click', () => onCellClick(i));
    btn.addEventListener('focus', () => { setFocusIndex(i); renderPreview(); });
    btn.addEventListener('blur', () => renderPreview());
    btn.addEventListener('pointerenter', () => { hoverIndex = i; renderPreview(); });
    btn.addEventListener('pointerleave', () => { if (hoverIndex === i) hoverIndex = null; renderPreview(); });
    els.board.appendChild(btn);
    cellButtons.push(btn);
  }
  // Layer for the bars that show scoring pairs (purely visual).
  const pairLayer = document.createElement('div');
  pairLayer.className = 'pair-layer';
  pairLayer.setAttribute('aria-hidden', 'true');
  els.board.appendChild(pairLayer);

  /* ---------- Helpers ---------- */

  function isHumanTurn() {
    return !state.over && state.current === G.HUMAN && !computerThinking;
  }

  function name(player) { return player === G.HUMAN ? 'You' : 'Computer'; }
  const plural = F.plural;

  // Everything the page needs to know about claiming square i, from the
  // human's point of view, using only the rules engine.
  //   { cost, affordable, energy, gain, gainSquares, gainPairs, neighbors }
  function claimPreview(i) {
    if (state.board[i] !== null) return null;
    const cost = G.claimCost(state, G.HUMAN, i);
    const energy = state.energy[G.HUMAN];
    const before = G.scoreBreakdown(state, G.HUMAN);

    // The engine only applies moves for the player whose turn it is, so
    // preview against a copy where it is the human's turn (this matters only
    // while the computer is thinking; otherwise the copy equals the state).
    const view = G.cloneState(state);
    view.current = G.HUMAN;
    view.over = false;

    const legal = G.legalActions(view, G.HUMAN)
      .some(a => a.type === 'claim' && a.index === i);
    let after;
    if (legal) {
      after = G.scoreBreakdown(G.applyAction(view, { type: 'claim', index: i }, G.HUMAN), G.HUMAN);
    } else {
      // Not affordable yet: score the square as if it were yours, so the
      // player can still see what it would be worth.
      view.board[i] = G.HUMAN;
      after = G.scoreBreakdown(view, G.HUMAN);
    }
    return {
      cost,
      affordable: legal,
      energy,
      neighbors: G.opponentNeighborCount(state, G.HUMAN, i),
      gain: after.total - before.total,
      gainSquares: after.squares - before.squares,
      gainPairs: after.pairs - before.pairs,
      totalAfter: after.total,
    };
  }

  function costBreakdown(p) {
    return '1 base' + (p.neighbors > 0
      ? ' + ' + p.neighbors + ' for ' + (p.neighbors === 1 ? 'a computer square' : plural(p.neighbors, 'computer square')) + ' beside it'
      : '');
  }
  function gainBreakdown(p) {
    return plural(p.gainSquares, 'square') + ' + ' + plural(p.gainPairs, 'pair');
  }
  function shortfall(p) {
    return 'Needs ' + p.cost + ' energy, you have ' + p.energy + '.';
  }

  function breakdownText(b) {
    return plural(b.squares, 'square') + ' + ' + plural(b.pairs, 'pair');
  }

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
        ? plural(n, 'computer square')
        : n + ' of your squares';
      breakdown += ' + ' + n + ' for being next to ' + beside;
    }
    return who + ' claimed ' + G.cellLabel(record.index) + ' for ' + record.cost +
      ' energy (' + breakdown + '). Energy ' + record.energyBefore + ' → ' + record.energyAfter + '.';
  }

  // Short version for the status line.
  function shortMove(record, gain) {
    const who = record.player === G.HUMAN ? 'You' : 'Computer';
    if (record.type === 'charge') return who + ' charged to ' + record.energyAfter + ' energy.';
    return who + ' claimed ' + G.cellLabel(record.index) + ' for ' + record.cost + ' energy' +
      (gain ? ' (' + F.signedPoints(gain) + ')' : '') + '.';
  }

  function addLog(record, why) {
    logEntries.unshift({ who: record.player, text: describeMove(record), why });
  }

  /* ---------- Rendering ---------- */

  function svgMark(owner) {
    // You = filled circle, Computer = filled diamond: shape, not just colour.
    return owner === G.HUMAN
      ? '<svg class="mark" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="7.5"/></svg>'
      : '<svg class="mark" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M10 1.5 18.5 10 10 18.5 1.5 10Z"/></svg>';
  }

  function renderBoard() {
    const humanTurn = isHumanTurn();
    for (let i = 0; i < G.CELL_COUNT; i++) {
      const btn = cellButtons[i];
      const owner = state.board[i];
      const label = G.cellLabel(i);
      const isLast = i === lastMoveIndex;
      btn.className = 'cell';
      btn.removeAttribute('title');

      if (owner) {
        btn.classList.add(owner);
        btn.setAttribute('aria-disabled', 'true');
        btn.innerHTML = svgMark(owner) +
          '<span class="owner">' + (owner === G.HUMAN ? 'You' : 'CPU') + '</span>';
        btn.setAttribute('aria-label', label + ', ' + (owner === G.HUMAN ? 'your square' : 'computer’s square') +
          (isLast ? ', latest move' : ''));
      } else {
        const p = claimPreview(i);
        btn.classList.add('empty', p.affordable ? 'affordable' : 'unaffordable');
        btn.setAttribute('aria-disabled', humanTurn && p.affordable ? 'false' : 'true');
        btn.innerHTML =
          '<span class="cost">⚡' + p.cost + '</span>' +
          '<span class="gain">+' + p.gain + '</span>';
        let text = label + ', empty. ';
        if (p.affordable) {
          text += 'Claim for ' + p.cost + ' energy (' + costBreakdown(p) + '), ' + F.signedPoints(p.gain) +
            ' (' + gainBreakdown(p) + ').';
        } else {
          text += shortfall(p) + ' Would add ' + plural(p.gain, 'point') + '.';
        }
        if (!humanTurn && !state.over) text += ' Wait for your turn.';
        btn.setAttribute('aria-label', text);
      }
      if (isLast) {
        btn.classList.add('last-move');
        btn.insertAdjacentHTML('beforeend', '<span class="last-badge" aria-hidden="true">Last</span>');
      }
      btn.tabIndex = i === focusIndex ? 0 : -1;
    }

    // Scoring pairs: a bar across the gap between two same-owner neighbours.
    // Each pair is drawn once (looking right and down only, like the scorer).
    let bars = '';
    for (let i = 0; i < G.CELL_COUNT; i++) {
      const owner = state.board[i];
      if (!owner) continue;
      for (const n of G.neighborsOf(i)) {
        if (n <= i || state.board[n] !== owner) continue;
        const dir = n === i + 1 ? 'h' : 'v';
        bars += '<span class="pair ' + dir + ' ' + owner + '" style="--r:' + G.rowOf(i) + ';--c:' + G.colOf(i) + '"></span>';
      }
    }
    pairLayer.innerHTML = bars;
  }

  function renderStatus() {
    const pill = els.statusPill;
    pill.className = 'status-pill';
    let title, detail;
    const last = state.history[state.history.length - 1];
    if (state.over) {
      const r = G.result(state);
      pill.classList.add('over');
      title = 'Game over';
      detail = r.winner === 'draw'
        ? 'It’s a draw, ' + r.scores.human + '–' + r.scores.computer + '.'
        : r.winner === G.HUMAN
          ? 'You win ' + r.scores.human + '–' + r.scores.computer + '.'
          : 'The computer wins ' + r.scores.computer + '–' + r.scores.human + '.';
    } else if (computerThinking) {
      pill.classList.add('computer', 'thinking');
      title = 'Computer’s turn';
      detail = (last ? shortMove(last, lastHumanGain) + ' ' : '') + 'Computer is thinking…';
    } else {
      pill.classList.add('human');
      title = 'Your turn';
      const lead = notice || (last && last.player === G.COMPUTER ? shortMove(last) : '');
      detail = (lead ? lead + ' ' : '') + 'You have ' + state.energy[G.HUMAN] + ' energy, ' +
        plural(G.turnsRemaining(state, G.HUMAN), 'turn') + ' left.';
    }
    els.statusTitle.textContent = title;
    els.statusDetail.textContent = detail;
  }

  // The preview panel follows the pointer first, then keyboard focus.
  function renderPreview() {
    let i = hoverIndex;
    if (i === null) {
      const active = document.activeElement;
      if (active && active.classList && active.classList.contains('cell')) i = Number(active.dataset.index);
    }
    const panel = els.preview;
    panel.className = 'preview';
    if (i === null || state.over) {
      if (state.over) {
        els.previewTitle.textContent = 'Final board';
        els.previewBody.textContent = 'Bars between squares mark the pairs that scored.';
      } else if (notice) {
        panel.classList.add('blocked');
        els.previewTitle.textContent = 'Not available';
        els.previewBody.textContent = notice;
      } else {
        els.previewTitle.textContent = 'Claim preview';
        els.previewBody.textContent = 'Point at or focus a square to see its cost and the points it adds.';
      }
      return;
    }
    const label = G.cellLabel(i);
    const owner = state.board[i];
    if (owner) {
      panel.classList.add(owner);
      els.previewTitle.textContent = label + ' · ' + (owner === G.HUMAN ? 'your square' : 'computer’s square');
      els.previewBody.textContent = (i === lastMoveIndex ? 'Latest move. ' : '') + 'Already claimed.';
      return;
    }
    const p = claimPreview(i);
    if (p.affordable) {
      panel.classList.add('ok');
      els.previewTitle.textContent = label + ' · costs ' + p.cost + ' · ' + F.signedPoints(p.gain);
      els.previewBody.textContent = 'Cost: ' + costBreakdown(p) + '. Points: ' + gainBreakdown(p) +
        ', score ' + (p.totalAfter - p.gain) + ' → ' + p.totalAfter + '. Energy ' + p.energy + ' → ' + (p.energy - p.cost) + '.';
    } else {
      panel.classList.add('blocked');
      els.previewTitle.textContent = label + ' · can’t afford yet';
      els.previewBody.textContent = shortfall(p) + ' Cost: ' + costBreakdown(p) + '. Would add ' + F.signedPoints(p.gain) +
        ' (' + gainBreakdown(p) + ').' + (G.canCharge(state, G.HUMAN) ? ' Charge first for +2.' : '');
    }
    if (!isHumanTurn() && !state.over) els.previewBody.textContent += ' (Wait for your turn.)';
  }

  function render() {
    const humanTurn = isHumanTurn();
    renderBoard();

    // Player cards and the compact scoreboard
    for (const p of [G.HUMAN, G.COMPUTER]) {
      const breakdown = G.scoreBreakdown(state, p);
      $('energy-' + p).textContent = state.energy[p];
      $('score-' + p).textContent = breakdown.total;
      $('score-detail-' + p).textContent = breakdownText(breakdown);
      $('turns-' + p).textContent = G.turnsRemaining(state, p);
      $('mini-score-' + p).textContent = breakdown.total;
      $('mini-unit-' + p).textContent = F.pointsUnit(breakdown.total);
      $('mini-energy-' + p).textContent = state.energy[p];
      const pips = $('pips-' + p);
      pips.innerHTML = '';
      for (let k = 0; k < G.MAX_ENERGY; k++) {
        const pip = document.createElement('i');
        if (k < state.energy[p]) pip.className = 'on';
        pips.appendChild(pip);
      }
      els.cards[p].classList.toggle('active', !state.over && state.current === p);
    }

    // Charge button: aria-disabled keeps keyboard focus on it during the computer's turn.
    const chargeable = humanTurn && G.canCharge(state, G.HUMAN);
    els.chargeBtn.setAttribute('aria-disabled', chargeable ? 'false' : 'true');
    if (state.energy[G.HUMAN] >= G.MAX_ENERGY && !state.over) {
      els.chargeHint.textContent = 'Energy is full (6), so you can’t charge. Claim a square instead.';
    } else {
      els.chargeHint.textContent = 'Each empty square shows its cost (⚡) and the points it adds (+). Click or tap one to claim it.';
    }

    renderStatus();
    renderPreview();

    // Log
    els.log.innerHTML = '';
    if (logEntries.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty-log';
      li.textContent = 'No moves yet.';
      els.log.appendChild(li);
    }
    logEntries.forEach((entry, k) => {
      const li = document.createElement('li');
      li.className = entry.who + (k === 0 ? ' latest' : '');
      li.textContent = entry.text;
      if (entry.why) {
        const why = document.createElement('span');
        why.className = 'why';
        why.textContent = 'Why: ' + entry.why;
        li.appendChild(why);
      }
      els.log.appendChild(li);
    });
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
    // Explain each total from its parts, e.g. "You 15 = 9 squares + 6 pairs".
    els.overlayScores.innerHTML = '';
    for (const p of [G.HUMAN, G.COMPUTER]) {
      const b = G.scoreBreakdown(state, p);
      const row = document.createElement('p');
      row.className = 'score-line ' + p;
      row.dataset.player = p;
      row.innerHTML = svgMark(p);
      const who = document.createElement('span');
      who.className = 'score-who';
      who.textContent = name(p) + ' ' + r.scores[p];
      const eq = document.createElement('span');
      eq.className = 'score-eq';
      eq.textContent = ' = ' + breakdownText(b);
      row.append(who, eq);
      els.overlayScores.appendChild(row);
    }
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
      // The UI explains unavailable moves first, so this is a safety net only.
      notice = 'Illegal move: ' + err.message;
      render();
      return;
    }
    const before = G.score(state, G.HUMAN);
    state = next;
    notice = null;
    const record = state.history[state.history.length - 1];
    lastHumanGain = G.score(state, G.HUMAN) - before;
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
    setFocusIndex(index);
    if (!isHumanTurn()) return;
    if (state.board[index] !== null) {
      notice = G.cellLabel(index) + ' is already taken.';
      render();
      return;
    }
    const p = claimPreview(index);
    if (!p.affordable) {
      notice = "Can't claim " + G.cellLabel(index) + ': it needs ' + p.cost + ' energy and you have ' + p.energy + '.' +
        (G.canCharge(state, G.HUMAN) ? ' Charge first, or pick a cheaper square.' : '');
      render();
      return;
    }
    playHuman({ type: 'claim', index });
  }

  function onCharge() {
    if (!isHumanTurn()) return;
    if (!G.canCharge(state, G.HUMAN)) {
      notice = 'Energy is full (' + G.MAX_ENERGY + '), so you can’t charge. Claim a square instead.';
      render();
      return;
    }
    playHuman({ type: 'charge' });
  }

  /* ---------- Keyboard: arrow keys move around the board ---------- */

  function setFocusIndex(i) {
    if (focusIndex === i) return;
    cellButtons[focusIndex].tabIndex = -1;
    focusIndex = i;
    cellButtons[i].tabIndex = 0;
  }

  els.board.addEventListener('keydown', (e) => {
    const i = focusIndex, r = G.rowOf(i), c = G.colOf(i), S = G.SIZE;
    let n = null;
    switch (e.key) {
      case 'ArrowUp':    n = r > 0 ? i - S : i; break;
      case 'ArrowDown':  n = r < S - 1 ? i + S : i; break;
      case 'ArrowLeft':  n = c > 0 ? i - 1 : i; break;
      case 'ArrowRight': n = c < S - 1 ? i + 1 : i; break;
      case 'Home':       n = r * S; break;
      case 'End':        n = r * S + S - 1; break;
      default: return;
    }
    e.preventDefault();
    setFocusIndex(n);
    cellButtons[n].focus();
  });

  function restart() {
    if (computerTimer) { clearTimeout(computerTimer); computerTimer = null; }
    computerThinking = false;
    state = G.newGame();
    lastMoveIndex = null;
    logEntries = [];
    notice = null;
    els.overlay.hidden = true;
    render();
    els.chargeBtn.focus();
  }

  /* ---------- Wire up buttons ---------- */

  els.chargeBtn.addEventListener('click', onCharge);
  els.chargeBtn.addEventListener('pointerenter', () => {
    if (!isHumanTurn() || hoverIndex !== null) return;
    els.preview.className = 'preview';
    els.previewTitle.textContent = 'Charge · +2 energy';
    els.previewBody.textContent = G.canCharge(state, G.HUMAN)
      ? 'Energy ' + state.energy[G.HUMAN] + ' → ' + Math.min(G.MAX_ENERGY, state.energy[G.HUMAN] + G.CHARGE_AMOUNT) + ' (max ' + G.MAX_ENERGY + '). Uses your turn.'
      : 'Energy is full (' + G.MAX_ENERGY + '); claim a square instead.';
  });
  els.chargeBtn.addEventListener('pointerleave', renderPreview);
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
