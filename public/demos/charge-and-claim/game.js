/* ==========================================================================
   game.js — The RULES of Charge & Claim.

   This file is pure logic. It knows nothing about the web page and contains
   no randomness. Every function either answers a question about a game
   state ("what does this square cost?") or returns a brand-new state
   ("here is the board after that move"). The old state is never modified,
   which makes the rules easy to test and easy for a smarter computer
   opponent to "imagine" moves without breaking the real game.

   Works in two places:
     - In the browser, as the global object  window.ChargeClaim
     - In Node.js, via  require('./game.js')   (used by tests.js)
   ========================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();            // Node.js
  } else {
    root.ChargeClaim = factory();          // Browser
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- Constants (the numbers from the rule sheet) ---------- */
  const SIZE = 4;                    // 4x4 board
  const CELL_COUNT = SIZE * SIZE;    // 16 squares, numbered 0..15
  const START_ENERGY = 3;
  const MAX_ENERGY = 6;
  const CHARGE_AMOUNT = 2;
  const TURNS_PER_PLAYER = 12;

  const HUMAN = 'human';
  const COMPUTER = 'computer';

  function opponentOf(player) {
    return player === HUMAN ? COMPUTER : HUMAN;
  }

  /* ---------- Creating and copying a game state ---------- */

  // A "state" is a plain object describing everything about the game.
  function newGame() {
    return {
      board: new Array(CELL_COUNT).fill(null), // null | 'human' | 'computer'
      energy: { [HUMAN]: START_ENERGY, [COMPUTER]: START_ENERGY },
      turnsTaken: { [HUMAN]: 0, [COMPUTER]: 0 },
      current: HUMAN,                          // the human always moves first
      over: false,
      history: [],                             // one record per move played
    };
  }

  function cloneState(state) {
    return {
      board: state.board.slice(),
      energy: { ...state.energy },
      turnsTaken: { ...state.turnsTaken },
      current: state.current,
      over: state.over,
      history: state.history.slice(),
    };
  }

  /* ---------- Board geometry ---------- */

  function rowOf(index) { return Math.floor(index / SIZE); }
  function colOf(index) { return index % SIZE; }

  // Human-friendly names: columns A-D, rows 1-4. Index 0 is "A1", 15 is "D4".
  function cellLabel(index) {
    return String.fromCharCode(65 + colOf(index)) + (rowOf(index) + 1);
  }

  // The squares directly above, below, left and right. Diagonals never count.
  function neighborsOf(index) {
    const r = rowOf(index), c = colOf(index), out = [];
    if (r > 0)        out.push(index - SIZE); // up
    if (r < SIZE - 1) out.push(index + SIZE); // down
    if (c > 0)        out.push(index - 1);    // left
    if (c < SIZE - 1) out.push(index + 1);    // right
    return out;
  }

  /* ---------- Asking about moves ---------- */

  // Cost to claim a square: 1, plus 1 for each neighboring square the
  // OPPONENT owns. Returns null if the square is occupied or doesn't exist.
  function claimCost(state, player, index) {
    if (!Number.isInteger(index) || index < 0 || index >= CELL_COUNT) return null;
    if (state.board[index] !== null) return null;
    const opponent = opponentOf(player);
    let cost = 1;
    for (const n of neighborsOf(index)) {
      if (state.board[n] === opponent) cost += 1;
    }
    return cost;
  }

  // How many of the cost points came from opponent neighbors (for explanations).
  function opponentNeighborCount(state, player, index) {
    const opponent = opponentOf(player);
    return neighborsOf(index).filter(n => state.board[n] === opponent).length;
  }

  function canCharge(state, player) {
    return !state.over && state.energy[player] < MAX_ENERGY;
  }

  function canClaim(state, player, index) {
    if (state.over) return false;
    const cost = claimCost(state, player, index);
    return cost !== null && state.energy[player] >= cost;
  }

  // Every action the player is allowed to take right now.
  // Charge looks like { type: 'charge' }.
  // Claim looks like  { type: 'claim', index: 5, cost: 2 }.
  function legalActions(state, player) {
    player = player || state.current;
    if (state.over) return [];
    const actions = [];
    if (canCharge(state, player)) actions.push({ type: 'charge' });
    for (let i = 0; i < CELL_COUNT; i++) {
      if (canClaim(state, player, i)) {
        actions.push({ type: 'claim', index: i, cost: claimCost(state, player, i) });
      }
    }
    return actions;
  }

  function isBoardFull(state) {
    return state.board.every(cell => cell !== null);
  }

  /* ---------- Playing a move ---------- */

  // Returns a NEW state with the action applied and the turn passed to the
  // other player. Throws an Error (with a readable message) if the move is
  // illegal. The UI never lets an illegal move reach this point, but the
  // rules protect themselves anyway.
  function applyAction(state, action, player) {
    player = player || state.current;
    if (state.over) throw new Error('The game is over.');
    if (player !== state.current) throw new Error('It is not ' + player + "'s turn.");
    if (!action || typeof action.type !== 'string') throw new Error('Invalid action.');

    const next = cloneState(state);
    const energyBefore = state.energy[player];
    const record = { player, type: action.type, energyBefore };

    if (action.type === 'charge') {
      if (!canCharge(state, player)) {
        throw new Error('Cannot charge: energy is already at the maximum of ' + MAX_ENERGY + '.');
      }
      next.energy[player] = Math.min(MAX_ENERGY, energyBefore + CHARGE_AMOUNT);

    } else if (action.type === 'claim') {
      const cost = claimCost(state, player, action.index);
      if (cost === null) throw new Error('Cannot claim: that square is not empty (or does not exist).');
      if (energyBefore < cost) {
        throw new Error('Cannot claim: it costs ' + cost + ' energy but ' + player + ' only has ' + energyBefore + '.');
      }
      next.board[action.index] = player;
      next.energy[player] = energyBefore - cost;
      record.index = action.index;
      record.cost = cost;
      record.opponentNeighbors = opponentNeighborCount(state, player, action.index);

    } else {
      throw new Error('Unknown action type: ' + action.type);
    }

    record.energyAfter = next.energy[player];
    next.history.push(record);
    next.turnsTaken[player] += 1;
    next.current = opponentOf(player);

    // The game ends when the board fills OR both players have used 12 turns.
    const allTurnsUsed =
      next.turnsTaken[HUMAN] >= TURNS_PER_PLAYER &&
      next.turnsTaken[COMPUTER] >= TURNS_PER_PLAYER;
    next.over = isBoardFull(next) || allTurnsUsed;

    return next;
  }

  /* ---------- Scoring ---------- */

  // 1 point per owned square, plus 1 per horizontal/vertical pair of your
  // own squares. Each pair is counted once: from every square we only look
  // RIGHT and DOWN, so the pair (A1,B1) is seen from A1 but never from B1.
  function scoreBreakdown(state, player) {
    let squares = 0, pairs = 0;
    for (let i = 0; i < CELL_COUNT; i++) {
      if (state.board[i] !== player) continue;
      squares += 1;
      if (colOf(i) < SIZE - 1 && state.board[i + 1] === player) pairs += 1;    // right
      if (rowOf(i) < SIZE - 1 && state.board[i + SIZE] === player) pairs += 1; // down
    }
    return { squares, pairs, total: squares + pairs };
  }

  function score(state, player) {
    return scoreBreakdown(state, player).total;
  }

  function turnsRemaining(state, player) {
    return Math.max(0, TURNS_PER_PLAYER - state.turnsTaken[player]);
  }

  // Who won? Only meaningful once state.over is true.
  function result(state) {
    const h = score(state, HUMAN);
    const c = score(state, COMPUTER);
    let winner = 'draw';
    if (h > c) winner = HUMAN;
    else if (c > h) winner = COMPUTER;
    return {
      winner,
      scores: { [HUMAN]: h, [COMPUTER]: c },
      endedBy: isBoardFull(state) ? 'board-full' : 'turns',
    };
  }

  return {
    SIZE, CELL_COUNT, START_ENERGY, MAX_ENERGY, CHARGE_AMOUNT, TURNS_PER_PLAYER,
    HUMAN, COMPUTER,
    opponentOf, newGame, cloneState, rowOf, colOf, cellLabel, neighborsOf,
    claimCost, opponentNeighborCount, canCharge, canClaim, legalActions,
    isBoardFull, applyAction, scoreBreakdown, score, turnsRemaining, result,
  };
}));
